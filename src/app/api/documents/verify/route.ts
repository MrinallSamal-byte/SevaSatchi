import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { readSession } from "@/lib/session";
import { decryptString } from "@/lib/crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

/** Resolve the stored dataUrl field to a base64 data URL the VLM can consume. */
async function resolveToDataUrl(stored: string): Promise<string> {
  // Legacy: value is already a data URL.
  if (stored.startsWith("data:")) return stored;

  // New-style: value is a relative file path like "sessionId/uuid.jpg"
  const uploadRoot = process.env.UPLOAD_DIR ?? join(process.cwd(), "upload");
  const filePath = join(uploadRoot, stored);
  if (!existsSync(filePath)) throw new Error(`Document file missing on disk: ${stored}`);

  const ext = stored.split(".").pop()?.toLowerCase() ?? "bin";
  const mime = EXT_TO_MIME[ext] ?? "application/octet-stream";
  const buf = await readFile(filePath);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/documents/verify
 * Body: { id: string, sessionId: string }
 * Uses the VLM to check whether the uploaded document appears sufficient for
 * the scheme's required documents. Returns { verifyStatus, verifyNote }.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`vlm:${ip}`, 15, 60 * 60 * 1000))) {
      return NextResponse.json(
        { success: false, error: "Too many verification requests. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    // Owner derived from the signed cookie — NEVER a client-supplied sessionId.
    // (Sibling document routes already do this; this route was the last BOLA hole.)
    const sessionId = readSession(req);
    if (!id || !sessionId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const doc = await db.document.findFirst({ where: { id, sessionId }, include: { scheme: true } });
    if (!doc) {
      return NextResponse.json({ success: false, error: "Document not found" }, { status: 404 });
    }

    // Build the VLM prompt.
    const requiredDocs = doc.scheme
      ? JSON.parse(doc.scheme.documents || "[]") as string[]
      : [];
    const schemeName = doc.scheme?.title ?? "the selected scheme";
    const prompt = `This is a photograph of a document uploaded by an Indian citizen applying for the government scheme "${schemeName}". The scheme requires these documents: ${requiredDocs.join(", ")}.

Examine the image and answer:
1. What document does this appear to be? (e.g., caste certificate, income certificate, Aadhaar, bank passbook, mark sheet, photo)
2. Is it legible and complete (not cut off, not blurry)?
3. Does it appear to match one of the required documents listed?

Respond in 2-3 short sentences. Do NOT extract or state any personal numbers visible in the document. If you cannot read it, say so.`;

    const { getAiClient } = await import("@/lib/ai");
    const ai = getAiClient("vision");

    if (!ai.client) {
      throw new Error("No AI client configured");
    }

    const response = await ai.client.chat.completions.create({
      model: ai.visionModel,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: await resolveToDataUrl(decryptString(doc.dataUrl)) } },
          ] as any,
        },
      ],
      thinking: { type: "disabled" },
    } as any);

    const note = (response.choices[0]?.message?.content ?? "").trim();
    // Simple heuristic status.
    const lower = note.toLowerCase();
    const verifyStatus =
      /legible|complete|matches|clearly|valid/.test(lower) && !/cannot|unread|blurry|cut off/.test(lower)
        ? "verified"
        : /cannot|unread|blurry|cut off|unclear|not legible/.test(lower)
        ? "insufficient"
        : "unchecked";

    // Scope the write to the owner too, so the update can never touch another session's row.
    await db.document.updateMany({
      where: { id, sessionId },
      data: { verifyStatus, verifyNote: note.slice(0, 600), verifiedAt: new Date() },
    });

    return NextResponse.json({ success: true, verifyStatus, verifyNote: note });
  } catch (err) {
    console.error("[/api/documents/verify] error", err);
    return NextResponse.json(
      { success: false, error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
