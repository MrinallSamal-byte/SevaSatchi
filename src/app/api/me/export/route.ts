import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getSession, withSessionCookie } from "@/lib/session";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * GET /api/me/export — DPDP data access right.
 * The session is derived from the signed httpOnly cookie (NOT a request param),
 * so a caller can only export their OWN data. Document file contents are NOT
 * included (only metadata) — the encrypted blobs are not exported for safety.
 */
export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`export:${ip}`, 10, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const sess = getSession(req);
    const sessionId = sess.sessionId;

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

    return withSessionCookie(
      NextResponse.json({
        success: true,
        exportedAt: new Date().toISOString(),
        sessionId,
        note: "Document file contents are not included for safety; only metadata is exported.",
        data: { applications, documents, events, consents, reminders },
      }),
      sess
    );
  } catch (err) {
    console.error("[/api/me/export] error", err);
    return NextResponse.json({ success: false, error: "Export failed" }, { status: 500 });
  }
}
