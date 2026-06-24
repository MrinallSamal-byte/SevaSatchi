import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { serializeApplication } from "@/lib/scheme";
import { checkCaseworkerPasscode, signToken, verifyToken } from "@/lib/auth";
import { getClientIp, rateLimit, rateLimitDurable } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const CW_COOKIE = "cw_token";
const CW_TTL_SECONDS = 7 * 24 * 60 * 60; // matches the signed-token TTL

/**
 * POST /api/caseworker — exchange the passcode for a short-lived, httpOnly role
 * cookie. The passcode travels in the request BODY (never the URL), is compared
 * in constant time, and is brute-force rate-limited per IP.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await rateLimitDurable(`cw-login:${ip}`, 5, 15 * 60 * 1000))) {
    return NextResponse.json({ success: false, error: "Too many attempts. Please wait." }, { status: 429 });
  }
  let passcode = "";
  try {
    const body = await req.json();
    passcode = String(body.passcode ?? "");
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });
  }
  if (!passcode || !checkCaseworkerPasscode(passcode)) {
    await audit("caseworker_login_failed", { ip });
    return NextResponse.json({ success: false, error: "Invalid passcode." }, { status: 401 });
  }
  await audit("caseworker_login", { ip });
  const res = NextResponse.json({ success: true });
  res.cookies.set(CW_COOKIE, signToken("caseworker", "caseworker"), {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    maxAge: CW_TTL_SECONDS,
  });
  return res;
}

/**
 * GET /api/caseworker — all beneficiary applications, gated by the role cookie.
 * Requires a valid caseworker token; nothing is exposed via a URL secret.
 */
export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (!rateLimit(`cw-view:${ip}`, 120, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: "Too many requests" }, { status: 429 });
    }
    const claims = verifyToken(req.cookies.get(CW_COOKIE)?.value);
    if (!claims || claims.role !== "caseworker") {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const apps = await db.application.findMany({
      include: { scheme: { select: { slug: true, title: true, icon: true, category: true, steps: true } } },
      orderBy: { updatedAt: "desc" },
      take: 500,
    });
    await audit("caseworker_view", { ip, detail: { count: apps.length } });
    return NextResponse.json({
      success: true,
      count: apps.length,
      applications: apps.map(serializeApplication),
    });
  } catch (err) {
    console.error("[/api/caseworker GET] error", err);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}

/** DELETE /api/caseworker — sign out (clear the role cookie). */
export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(CW_COOKIE, "", { httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", maxAge: 0 });
  return res;
}
