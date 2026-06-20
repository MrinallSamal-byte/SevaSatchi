import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * POST /api/otp/request
 * Body: { phone: string }
 * Generates a 6-digit OTP, stores a hash, and (in dev) returns the code so it
 * can be shown on-screen. In prod, an SMS provider sends it — configured via
 * env: SMS_PROVIDER=twilio|gupshup|console and provider credentials.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`otp-req:${ip}`, 5, 60 * 60 * 1000)) {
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

    // Generate 6-digit code.
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await sha256(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await db.otp.create({
      data: { phone, code, codeHash, expiresAt },
    });

    // Send via SMS provider if configured; otherwise dev-mode (return code).
    const provider = process.env.SMS_PROVIDER ?? "console";
    let devCode: string | undefined;
    if (provider === "console") {
      // Dev mode: log + return the code for on-screen display.
      console.log(`[OTP] ${phone}: ${code}`);
      devCode = code;
    } else {
      // Prod: integrate Twilio/Gupshup here. Left as a stub — fill in with
      // credentials when available.
      // await sendSms(phone, `Your SevaSaathi verification code is ${code}. Valid for 10 minutes.`);
      console.warn(`[OTP] SMS_PROVIDER=${provider} not yet implemented; code logged.`);
      devCode = code;
    }

    return NextResponse.json({
      success: true,
      // Only expose the code in dev mode. The client shows it in a dev banner.
      devCode: provider === "console" ? devCode : undefined,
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
