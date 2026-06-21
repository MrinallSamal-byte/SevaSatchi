// Session token signing + verification and role checks. Server-only.
//
// MVP-grade HMAC tokens (userId.role.issuedAt.mac) with a TTL and constant-time
// verification. Centralised here so every protected route validates the same
// way. (A full NextAuth migration can replace this without touching callers.)

import crypto from "node:crypto";
import { env } from "@/lib/env";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function hmac(payload: string): string {
  return crypto.createHmac("sha256", env.authSecret).update(payload).digest("hex");
}

export function signToken(userId: string, role: string): string {
  const issued = Date.now().toString(36);
  const payload = `${userId}.${role}.${issued}`;
  return `${payload}.${hmac(payload)}`;
}

export type TokenClaims = { userId: string; role: string };

export function verifyToken(token: string | null | undefined): TokenClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, role, issued, mac] = parts;
  const payload = `${userId}.${role}.${issued}`;
  const expected = hmac(payload);
  // Constant-time compare.
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const issuedMs = parseInt(issued, 36);
  if (!Number.isFinite(issuedMs) || Date.now() - issuedMs > TOKEN_TTL_MS) return null;
  return { userId, role };
}

/** Extract a bearer token from an Authorization header. */
export function bearerFrom(header: string | null): string | null {
  if (!header) return null;
  const m = header.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

/** Verify the request carries a valid token for one of the allowed roles. */
export function requireRole(
  authHeader: string | null,
  roles: string[]
): TokenClaims | null {
  const claims = verifyToken(bearerFrom(authHeader));
  if (!claims) return null;
  return roles.includes(claims.role) ? claims : null;
}

/** Constant-time passcode comparison for the caseworker demo gate. */
export function checkCaseworkerPasscode(input: string): boolean {
  const a = Buffer.from(input);
  const b = Buffer.from(env.caseworkerPasscode);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
