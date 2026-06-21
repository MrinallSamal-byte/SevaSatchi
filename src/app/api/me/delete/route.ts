import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * DELETE /api/me/delete?sessionId=xxx — DPDP erasure right.
 * Permanently deletes everything held against this anonymous session
 * (applications, uploaded documents, analytics events, consents, reminders,
 * family records). This is a real deletion, not a soft flag.
 */
export async function DELETE(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";

    const [apps, docs, events, consents, reminders, families] = await db.$transaction([
      db.application.deleteMany({ where: { sessionId } }),
      db.document.deleteMany({ where: { sessionId } }),
      db.event.deleteMany({ where: { sessionId } }),
      db.consent.deleteMany({ where: { sessionId } }),
      db.reminder.deleteMany({ where: { sessionId } }),
      db.family.deleteMany({ where: { sessionId } }),
    ]);

    // Audit the erasure itself (no PII — counts only).
    await audit("data_delete", {
      ip,
      detail: {
        applications: apps.count,
        documents: docs.count,
        events: events.count,
        consents: consents.count,
        reminders: reminders.count,
        families: families.count,
      },
    });

    return NextResponse.json({ success: true, deleted: { applications: apps.count, documents: docs.count } });
  } catch (err) {
    console.error("[/api/me/delete] error", err);
    return NextResponse.json({ success: false, error: "Delete failed" }, { status: 500 });
  }
}
