import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getClientIp, rateLimitDurable } from "@/lib/rate-limit";
import { signToken } from "@/lib/auth";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/otp/verify
 * Body: { phone: string, code: string }
 * Verifies the OTP against its stored hash, creates/updates a User, and returns
 * a signed session token. Durably rate-limited per IP and per phone to bound
 * guessing across instances.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!(await rateLimitDurable(`otp-verify-ip:${ip}`, 20, 60 * 60 * 1000))) {
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    const code = String(body.code ?? "").trim();
    if (!/^\d{10}$/.test(phone) || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ success: false, error: "Invalid phone or code." }, { status: 400 });
    }
    // Per-phone guess cap.
    if (!(await rateLimitDurable(`otp-verify-phone:${phone}`, 10, 60 * 60 * 1000))) {
      return NextResponse.json(
        { success: false, error: "Too many attempts for this number. Request a new code." },
        { status: 429 }
      );
    }

    const otp = await db.otp.findFirst({
      where: { phone, consumed: false, expiresAt: { gte: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!otp) {
      return NextResponse.json(
        { success: false, error: "Code expired or not found. Request a new code." },
        { status: 400 }
      );
    }
    // Compare against the stored hash (the raw code is not trusted/stored in prod).
    const codeHash = await sha256(code);
    if (codeHash !== otp.codeHash) {
      await audit("otp_verify_fail", { ip });
      return NextResponse.json({ success: false, error: "Incorrect code." }, { status: 400 });
    }

    // Atomic single-use consume — guards the TOCTOU race where two concurrent
    // requests both pass the hash check before either marks the code used.
    const consumed = await db.otp.updateMany({
      where: { id: otp.id, consumed: false },
      data: { consumed: true },
    });
    if (consumed.count === 0) {
      return NextResponse.json(
        { success: false, error: "Code already used. Request a new code." },
        { status: 400 }
      );
    }
    const user = await db.user.upsert({ where: { phone }, create: { phone }, update: {} });
    const token = signToken(user.id, user.role);
    await audit("otp_verify_ok", { ip, userId: user.id });

    return NextResponse.json({
      success: true,
      token,
      user: { id: user.id, phone: user.phone, role: user.role, name: user.name },
    });
  } catch (err) {
    console.error("[/api/otp/verify] error", err);
    return NextResponse.json({ success: false, error: "Verification failed" }, { status: 500 });
  }
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
