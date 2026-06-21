import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimitDurable } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** POST /api/reminders — create a deadline reminder */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!(await rateLimitDurable(`reminders:${ip}`, 20, 60 * 60 * 1000))) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "").trim();
    const schemeId = body.schemeId ? String(body.schemeId) : undefined;
    const sendAtStr = body.sendAt ? String(body.sendAt) : undefined;
    const message = body.message ? String(body.message).slice(0, 500) : "Reminder: A scheme deadline is approaching. Visit SevaSaathi to check details.";

    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }

    // Validate phone before setting the channel — only accept a valid 10-digit number.
    const rawPhone = body.phone ? String(body.phone).replace(/\D/g, "") : undefined;
    const phone = rawPhone && /^\d{10}$/.test(rawPhone) ? rawPhone : undefined;
    if (body.phone && !phone) {
      return NextResponse.json(
        { success: false, error: "Phone must be a 10-digit Indian mobile number." },
        { status: 400 }
      );
    }
    const channel = phone ? "sms" : "inapp";

    // Default: send in 24h if no date supplied.
    const sendAt = sendAtStr ? new Date(sendAtStr) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    if (isNaN(sendAt.getTime())) {
      return NextResponse.json({ success: false, error: "Invalid sendAt date" }, { status: 400 });
    }
    // Reject past dates — a reminder in the past fires immediately on the next cron run.
    if (sendAt.getTime() <= Date.now()) {
      return NextResponse.json({ success: false, error: "sendAt must be a future date." }, { status: 400 });
    }

    const reminder = await db.reminder.create({
      data: { sessionId, schemeId, channel, sendAt, message, status: "pending" },
    });

    // Save the validated phone to the linked application record.
    if (phone && schemeId) {
      await db.application.updateMany({
        where: { sessionId, schemeId },
        data: { reminderOptIn: true, applicantPhone: phone },
      });
    }

    return NextResponse.json({ success: true, reminder: { id: reminder.id, sendAt: reminder.sendAt, channel } });
  } catch (err) {
    console.error("[/api/reminders POST] error", err);
    return NextResponse.json({ success: false, error: "Failed to create reminder" }, { status: 500 });
  }
}

/** GET /api/reminders?sessionId=xxx — list reminders for a session */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "sessionId required" }, { status: 400 });
    }
    const reminders = await db.reminder.findMany({
      where: { sessionId },
      orderBy: { sendAt: "asc" },
      select: { id: true, schemeId: true, channel: true, sendAt: true, status: true, message: true },
    });
    return NextResponse.json({ success: true, reminders });
  } catch (err) {
    console.error("[/api/reminders GET] error", err);
    return NextResponse.json({ success: false, error: "Failed to fetch reminders" }, { status: 500 });
  }
}
