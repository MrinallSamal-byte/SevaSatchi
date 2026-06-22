import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { getSession, readSession, withSessionCookie } from "@/lib/session";
import { encryptString, decryptString } from "@/lib/crypto";
import { sniffDocumentType } from "@/lib/upload";
import { writeFile, mkdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";

export const dynamic = "force-dynamic";

/** sessionId must be safe for use as a directory name — no traversal chars. */
function isSafeSessionId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

/** GET /api/documents — list the caller's own uploaded documents (cookie-scoped). */
export async function GET(req: NextRequest) {
  try {
    const sess = getSession(req);
    const docs = await db.document.findMany({
      where: { sessionId: sess.sessionId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        docType: true,
        label: true,
        verifyStatus: true,
        verifyNote: true,
        verifiedAt: true,
        createdAt: true,
        schemeId: true,
      },
    });
    return withSessionCookie(
      NextResponse.json({ success: true, count: docs.length, documents: docs }),
      sess
    );
  } catch (err) {
    console.error("[/api/documents GET] error", err);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}

/** POST /api/documents — upload a document (base64 data URL). */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`docs:${ip}`, 30, 60 * 60 * 1000))) {
      return NextResponse.json(
        { success: false, error: "Too many uploads. Please wait." },
        { status: 429 }
      );
    }
    // Owner derived from the signed cookie — uploads are bound to the caller.
    const sess = getSession(req);
    const sessionId = sess.sessionId;

    const body = await req.json();
    const schemeId = body.schemeId ? String(body.schemeId) : null;
    const docType = String(body.docType ?? "").trim();
    const label = String(body.label ?? "").trim();
    const dataUrl = String(body.dataUrl ?? "");

    if (!docType || !label || !dataUrl) {
      return NextResponse.json(
        { success: false, error: "docType, label, dataUrl required" },
        { status: 400 }
      );
    }

    // Defensive: minted ids are safe, but never trust a value used as a dir name.
    if (!isSafeSessionId(sessionId)) {
      return NextResponse.json({ success: false, error: "Invalid session." }, { status: 400 });
    }

    // Validate data-URL prefix.
    if (!dataUrl.startsWith("data:")) {
      return NextResponse.json({ success: false, error: "Invalid file." }, { status: 400 });
    }

    // Verify scheme exists if provided.
    if (schemeId) {
      const s = await db.scheme.findUnique({ where: { id: schemeId } });
      if (!s) return NextResponse.json({ success: false, error: "Scheme not found" }, { status: 404 });
    }

    // Decode the payload and validate by CONTENT (magic bytes), not the
    // attacker-supplied MIME prefix. Reject anything not in the allowlist.
    const base64Data = dataUrl.replace(/^data:[^;]+;base64,/, "");
    const fileBuffer = Buffer.from(base64Data, "base64");

    // Cap at 3 MB on DECODED bytes (not base64 length).
    if (fileBuffer.length > 3 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: "File too large (max 3 MB)." },
        { status: 413 }
      );
    }
    const sniffed = sniffDocumentType(fileBuffer);
    if (!sniffed) {
      return NextResponse.json(
        { success: false, error: "Unsupported file. Upload a JPG, PNG, WebP, GIF or PDF." },
        { status: 415 }
      );
    }
    const ext = sniffed.ext;

    // Write to upload/{sessionId}/{uuid}.{ext}
    const uploadRoot = process.env.UPLOAD_DIR ?? join(process.cwd(), "upload");
    const sessionDir = join(uploadRoot, sessionId);
    await mkdir(sessionDir, { recursive: true });
    const fileName = `${randomUUID()}.${ext}`;
    const filePath = join(sessionDir, fileName);
    await writeFile(filePath, fileBuffer);

    // Store the relative path (encrypted) in the DB — NOT the full base64 blob.
    const relPath = `${sessionId}/${fileName}`;
    let doc;
    try {
      doc = await db.document.create({
        data: {
          sessionId,
          schemeId,
          docType,
          label,
          // Encrypted at rest (AES-256-GCM). Stores file path, not raw blob.
          dataUrl: encryptString(relPath),
        },
        select: {
          id: true,
          docType: true,
          label: true,
          verifyStatus: true,
          createdAt: true,
        },
      });
    } catch (dbErr) {
      // Clean up the file if the DB row failed to create.
      try { await unlink(filePath); } catch { /* ignore */ }
      throw dbErr;
    }
    return withSessionCookie(NextResponse.json({ success: true, document: doc }), sess);
  } catch (err) {
    console.error("[/api/documents POST] error", err);
    return NextResponse.json({ success: false, error: "upload failed" }, { status: 500 });
  }
}

/** DELETE /api/documents?id=xxx — delete the caller's own document and its file. */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    // Owner from the signed cookie — a caller can only delete their own document.
    const sessionId = readSession(req);
    if (!id || !sessionId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Fetch the record first so we can remove the file from disk.
    const doc = await db.document.findFirst({ where: { id, sessionId }, select: { dataUrl: true } });
    if (doc) {
      try {
        const stored = decryptString(doc.dataUrl);
        // Only attempt file deletion for new-style path entries (not legacy data URLs).
        if (!stored.startsWith("data:") && !stored.includes("..")) {
          const uploadRoot = process.env.UPLOAD_DIR ?? join(process.cwd(), "upload");
          const filePath = join(uploadRoot, stored);
          if (existsSync(filePath)) await unlink(filePath);
        }
      } catch {
        // Non-fatal: proceed with DB deletion even if file cleanup fails.
      }
    }

    await db.document.deleteMany({ where: { id, sessionId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[/api/documents DELETE] error", err);
    return NextResponse.json({ success: false, error: "delete failed" }, { status: 500 });
  }
}
