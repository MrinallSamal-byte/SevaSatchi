import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { sendSms, smsIsDevMode } from "@/lib/sms";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/otp/request
 * Body: { phone: string }
 * Generates a 6-digit OTP, stores only its SHA-256 hash, and sends it via the
 * configured SMS provider. In console/dev mode the code is returned for
 * on-screen display. Rate-limited per IP AND per phone (so an attacker cannot
 * flood a victim's number).
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`otp-req-ip:${ip}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many OTP requests. Please wait an hour." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    if (!/^\d{10}$/.test(phone)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
    // Per-phone cap: protects a target number from OTP-bombing.
    if (!rateLimit(`otp-req-phone:${phone}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many codes sent to this number. Please wait." },
        { status: 429 }
      );
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await sha256(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    // Store only the hash as the source of truth. `code` is retained solely for
    // console/dev on-screen display; in production it is not surfaced.
    await db.otp.create({
      data: { phone, code: smsIsDevMode() ? code : "", codeHash, expiresAt },
    });

    const message = `Your SevaSaathi verification code is ${code}. Valid for 10 minutes. Never share this code.`;
    const sent = await sendSms(phone, message);
    await audit("otp_request", { ip, detail: { provider: sent.provider, ok: sent.ok } });

    if (!sent.ok && !smsIsDevMode()) {
      return NextResponse.json(
        { success: false, error: "Could not send the code right now. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      // Only expose the code in console/dev mode (shown in a dev banner).
      devCode: smsIsDevMode() ? code : undefined,
    });
  } catch (err) {
    console.error("[/api/otp/request] error", err);
    return NextResponse.json({ success: false, error: "OTP request failed" }, { status: 500 });
  }
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
