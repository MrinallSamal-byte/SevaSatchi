import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { decryptString } from "@/lib/crypto";
import { readSession } from "@/lib/session";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { existsSync } from "node:fs";

export const dynamic = "force-dynamic";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

/**
 * GET /api/documents/[id]/data?sessionId=xxx
 * Returns the raw file bytes for a stored document.
 * Handles both new-style (relative path) and legacy (base64 data URL) entries.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Owner is derived from the signed cookie — never from a request param —
    // so a caller can only read documents belonging to their own session.
    const sessionId = readSession(req);
    if (!id || !sessionId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const doc = await db.document.findFirst({ where: { id, sessionId } });
    if (!doc) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }

    const stored = decryptString(doc.dataUrl);

    // Legacy: stored value is a base64 data URL — return as JSON for client rendering.
    if (stored.startsWith("data:")) {
      return NextResponse.json({ success: true, dataUrl: stored });
    }

    // New-style: stored value is a relative path like "sessionId/uuid.jpg"
    // Guard against path-traversal in case a legacy or malformed DB row slips through.
    if (stored.includes("..") || stored.startsWith("/") || stored.startsWith("\\")) {
      return NextResponse.json({ success: false, error: "Invalid file path." }, { status: 400 });
    }
    const uploadRoot = process.env.UPLOAD_DIR ?? join(process.cwd(), "upload");
    const filePath = join(uploadRoot, stored);

    if (!existsSync(filePath)) {
      return NextResponse.json({ success: false, error: "File not found on disk" }, { status: 404 });
    }

    const ext = stored.split(".").pop()?.toLowerCase() ?? "bin";
    const contentType = EXT_TO_MIME[ext] ?? "application/octet-stream";

    const fileBuffer = await readFile(filePath);
    return new Response(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
        // Type is content-verified at upload; still forbid browser MIME sniffing.
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("[/api/documents/[id]/data GET] error", err);
    return NextResponse.json({ success: false, error: "Failed to serve file" }, { status: 500 });
  }
}
