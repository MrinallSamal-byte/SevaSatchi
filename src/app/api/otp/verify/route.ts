import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * POST /api/otp/verify
 * Body: { phone: string, code: string }
 * Verifies the OTP, creates/updates a User, returns a signed session token.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
    if (!rateLimit(`otp-verify:${ip}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const phone = String(body.phone ?? "").replace(/\D/g, "");
    const code = String(body.code ?? "").trim();
    if (!/^\d{10}$/.test(phone) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, error: "Invalid phone or code." },
        { status: 400 }
      );
    }

    // Find the most recent unused, unexpired OTP for this phone.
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
    if (otp.code !== code) {
      return NextResponse.json({ success: false, error: "Incorrect code." }, { status: 400 });
    }

    // Consume the OTP.
    await db.otp.update({ where: { id: otp.id }, data: { consumed: true } });

    // Create or fetch the user.
    const user = await db.user.upsert({
      where: { phone },
      create: { phone },
      update: {},
    });

    // Simple signed token (HMAC of userId). For prod, use NextAuth JWT.
    const token = await signToken(user.id, user.role);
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

async function signToken(userId: string, role: string): Promise<string> {
  const secret = process.env.AUTH_SECRET ?? "dev-secret-change-in-prod";
  const payload = `${userId}.${role}.${Date.now()}`;
  const mac = await sha256(`${payload}.${secret}`);
  return `${payload}.${mac}`;
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
