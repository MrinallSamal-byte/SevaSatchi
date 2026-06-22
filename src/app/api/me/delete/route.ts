import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getSession, withSessionCookie } from "@/lib/session";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { decryptString } from "@/lib/crypto";

export const dynamic = "force-dynamic";

/**
 * DELETE /api/me/delete — DPDP erasure right.
 * The session is derived from the signed httpOnly cookie, so a caller can only
 * erase their OWN data. Permanently deletes applications, uploaded documents
 * (rows AND on-disk files), analytics events, consents, reminders and family
 * records. This is a real deletion, not a soft flag.
 */
export async function DELETE(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`delete:${ip}`, 5, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const sess = getSession(req);
    const sessionId = sess.sessionId;

    // Unlink on-disk document files BEFORE deleting the rows (DPDP erasure must
    // remove the actual file bytes, not just the metadata).
    const docFiles = await db.document.findMany({ where: { sessionId }, select: { dataUrl: true } });
    const uploadRoot = process.env.UPLOAD_DIR ?? join(/*turbopackIgnore: true*/ process.cwd(), "upload");
    await Promise.all(
      docFiles.map(async (d) => {
        try {
          const stored = decryptString(d.dataUrl);
          if (!stored.startsWith("data:") && !stored.includes("..") && !stored.startsWith("/")) {
            await unlink(join(uploadRoot, stored));
          }
        } catch {
          /* file already gone or legacy data-URL row — non-fatal */
        }
      })
    );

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

    return withSessionCookie(
      NextResponse.json({ success: true, deleted: { applications: apps.count, documents: docs.count } }),
      sess
    );
  } catch (err) {
    console.error("[/api/me/delete] error", err);
    return NextResponse.json({ success: false, error: "Delete failed" }, { status: 500 });
  }
}
