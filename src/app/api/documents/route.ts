import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** GET /api/documents?sessionId=xxx — list this session's uploaded documents. */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const docs = await db.document.findMany({
      where: { sessionId },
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
    return NextResponse.json({ success: true, count: docs.length, documents: docs });
  } catch (err) {
    console.error("[/api/documents GET] error", err);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}

/** POST /api/documents — upload a document (base64 data URL). */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`docs:${ip}`, 30, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many uploads. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "").trim();
    const schemeId = body.schemeId ? String(body.schemeId) : null;
    const docType = String(body.docType ?? "").trim();
    const label = String(body.label ?? "").trim();
    let dataUrl = String(body.dataUrl ?? "");

    if (!sessionId || !docType || !label || !dataUrl) {
      return NextResponse.json(
        { success: false, error: "sessionId, docType, label, dataUrl required" },
        { status: 400 }
      );
    }
    // Cap at 3 MB to protect SQLite.
    if (dataUrl.length > 3 * 1024 * 1024 * 1.4) {
      return NextResponse.json(
        { success: false, error: "File too large (max 3 MB)." },
        { status: 413 }
      );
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

    const doc = await db.document.create({
      data: {
        sessionId,
        schemeId,
        docType,
        label,
        dataUrl,
      },
      select: {
        id: true,
        docType: true,
        label: true,
        verifyStatus: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ success: true, document: doc });
  } catch (err) {
    console.error("[/api/documents POST] error", err);
    return NextResponse.json({ success: false, error: "upload failed" }, { status: 500 });
  }
}

/** DELETE /api/documents?id=xxx&sessionId=yyy — delete a document. */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")?.trim();
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!id || !sessionId) {
      return NextResponse.json({ success: false, error: "id and sessionId required" }, { status: 400 });
    }
    await db.document.deleteMany({ where: { id, sessionId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[/api/documents DELETE] error", err);
    return NextResponse.json({ success: false, error: "delete failed" }, { status: 500 });
  }
}
