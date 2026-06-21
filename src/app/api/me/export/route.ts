import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * GET /api/me/export?sessionId=xxx — DPDP data access right.
 * Returns a copy of everything held against this anonymous session. Document
 * file contents are NOT included (only metadata) — the encrypted blobs are not
 * exported for safety.
 */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";

    const [applications, documents, events, consents, reminders] = await Promise.all([
      db.application.findMany({ where: { sessionId }, include: { scheme: { select: { title: true, slug: true } } } }),
      db.document.findMany({
        where: { sessionId },
        select: { id: true, docType: true, label: true, verifyStatus: true, verifyNote: true, verifiedAt: true, createdAt: true },
      }),
      db.event.findMany({ where: { sessionId }, select: { name: true, props: true, createdAt: true } }),
      db.consent.findMany({ where: { sessionId } }),
      db.reminder.findMany({ where: { sessionId } }),
    ]);

    await audit("data_export", { ip, sessionId, detail: { applications: applications.length, documents: documents.length } });

    return NextResponse.json({
      success: true,
      exportedAt: new Date().toISOString(),
      sessionId,
      note: "Document file contents are not included for safety; only metadata is exported.",
      data: { applications, documents, events, consents, reminders },
    });
  } catch (err) {
    console.error("[/api/me/export] error", err);
    return NextResponse.json({ success: false, error: "Export failed" }, { status: 500 });
  }
}
