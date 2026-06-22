import { NextRequest, NextResponse } from "next/server";
import { getSession, withSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * GET /api/session — establish (or read) the anonymous session.
 * Issues an httpOnly, signed session cookie on first visit and returns the
 * server-trusted session id so the client can key its own UI/query cache to the
 * same value. This is the only place the client learns its session id.
 */
export async function GET(req: NextRequest) {
  const sess = getSession(req);
  const res = NextResponse.json({ success: true, sessionId: sess.sessionId });
  return withSessionCookie(res, sess);
}
