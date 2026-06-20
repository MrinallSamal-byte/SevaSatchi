import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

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
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`vlm:${ip}`, 15, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many verification requests. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    const sessionId = String(body.sessionId ?? "").trim();
    if (!id || !sessionId) {
      return NextResponse.json({ success: false, error: "id and sessionId required" }, { status: 400 });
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

    const ZAI = (await import("z-ai-web-dev-sdk")).default;
    const zai = await ZAI.create();

    const response = await zai.chat.completions.createVision({
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: doc.dataUrl } },
          ],
        },
      ],
      thinking: { type: "disabled" },
    });

    const note = (response.choices[0]?.message?.content ?? "").trim();
    // Simple heuristic status.
    const lower = note.toLowerCase();
    const verifyStatus =
      /legible|complete|matches|clearly|valid/.test(lower) && !/cannot|unread|blurry|cut off/.test(lower)
        ? "verified"
        : /cannot|unread|blurry|cut off|unclear|not legible/.test(lower)
        ? "insufficient"
        : "unchecked";

    await db.document.update({
      where: { id },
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
