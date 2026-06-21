import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendSms } from "@/lib/sms";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/jobs/send-reminders — process pending reminders (cron job) */
export async function POST(req: NextRequest) {
  // Protect with a secret. Fail closed if CRON_SECRET is not configured.
  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ success: false, error: "CRON_SECRET not configured" }, { status: 503 });
  }
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ success: false, error: "Unauthorised" }, { status: 401 });
  }

  try {
    const now = new Date();
    const pending = await db.reminder.findMany({
      where: { status: "pending", sendAt: { lte: now } },
      take: 50,
    });

    let sent = 0;
    let failed = 0;

    for (const reminder of pending) {
      try {
        if (reminder.channel === "sms" || reminder.channel === "whatsapp") {
          // Get phone from the linked application.
          const app = reminder.schemeId
            ? await db.application.findFirst({
                where: { sessionId: reminder.sessionId, schemeId: reminder.schemeId },
                select: { applicantPhone: true },
              })
            : null;

          const phone = app?.applicantPhone;
          if (phone) {
            const result = await sendSms(phone, reminder.message);
            if (result.ok) {
              await db.reminder.update({ where: { id: reminder.id }, data: { status: "sent" } });
              sent++;
            } else {
              await db.reminder.update({ where: { id: reminder.id }, data: { status: "failed" } });
              failed++;
            }
          } else {
            // No phone available — mark as in-app only.
            await db.reminder.update({ where: { id: reminder.id }, data: { status: "sent" } });
            sent++;
          }
        } else {
          // In-app reminder — just mark as sent.
          await db.reminder.update({ where: { id: reminder.id }, data: { status: "sent" } });
          sent++;
        }
      } catch {
        await db.reminder.update({ where: { id: reminder.id }, data: { status: "failed" } });
        failed++;
      }
    }

    return NextResponse.json({ success: true, processed: pending.length, sent, failed });
  } catch (err) {
    console.error("[/api/jobs/send-reminders] error", err);
    return NextResponse.json({ success: false, error: "Failed" }, { status: 500 });
  }
}
