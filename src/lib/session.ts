// Server-trusted anonymous session identity. Server-only.
//
// SECURITY: prior to this, every per-user data route was authorized purely by a
// sessionId taken verbatim from the request (query/body) and generated on the
// CLIENT — i.e. spoofable and enumerable (IDOR/BOLA). We now bind identity to an
// httpOnly, signed cookie minted server-side with a CSPRNG. Routes derive the
// owner from the verified cookie ONLY and ignore any client-supplied sessionId
// for authorization. The raw sessionId is still the DB scoping key, so existing
// rows keep working; the cookie is what makes it unforgeable.

import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "ss_sid";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

/** HMAC-SHA256 (hex) over a payload using the app secret. */
function hmac(payload: string): string {
  return crypto.createHmac("sha256", env.authSecret).update(payload).digest("hex");
}

/** Generate a fresh, high-entropy session id (URL/cookie/dir-name safe). */
export function newSessionId(): string {
  // base64url -> [A-Za-z0-9_-]; with the "ss_" prefix this still satisfies the
  // isSafeSessionId guard used by the document upload directory.
  return "ss_" + crypto.randomBytes(18).toString("base64url");
}

/** Sign a session id into a tamper-proof cookie value: "<id>.<mac>". */
export function signSessionId(id: string): string {
  return `${id}.${hmac(id)}`;
}

/** Verify a signed cookie value and return the session id, or null if invalid. */
export function verifySignedSession(value: string | undefined | null): string | null {
  if (!value) return null;
  const idx = value.lastIndexOf(".");
  if (idx <= 0) return null;
  const id = value.slice(0, idx);
  const mac = value.slice(idx + 1);
  const expected = hmac(id);
  // Constant-time compare; lengths must match for timingSafeEqual.
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  // Defensive: the id must look like one we minted.
  if (!/^ss_[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  return id;
}

/** Read the verified session id from the request cookie, or null. */
export function readSession(req: NextRequest): string | null {
  return verifySignedSession(req.cookies.get(SESSION_COOKIE)?.value);
}

export type SessionContext = {
  /** Server-trusted session id — safe to use as the DB scoping key. */
  sessionId: string;
  /** True when a fresh session was minted (its cookie must be set on the response). */
  isNew: boolean;
  /** Signed cookie value to set when isNew. */
  cookieValue: string;
};

/**
 * Resolve the caller's session from the signed cookie, minting a new one if
 * absent/invalid. NEVER reads the session from the request body/query.
 */
export function getSession(req: NextRequest): SessionContext {
  const existing = readSession(req);
  if (existing) return { sessionId: existing, isNew: false, cookieValue: "" };
  const sessionId = newSessionId();
  return { sessionId, isNew: true, cookieValue: signSessionId(sessionId) };
}

/** Attach the session cookie to a response when a new session was minted. */
export function withSessionCookie<T extends NextResponse>(res: T, ctx: SessionContext): T {
  if (ctx.isNew) {
    res.cookies.set(SESSION_COOKIE, ctx.cookieValue, {
      httpOnly: true,
      secure: env.isProd, // allow plain-http localhost in dev
      sameSite: "lax",
      path: "/",
      maxAge: MAX_AGE_SECONDS,
    });
  }
  return res;
}
