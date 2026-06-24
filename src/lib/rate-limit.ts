/**
 * Tiny in-memory sliding-window rate limiter.
 * Good enough for a single-instance deployment. For multi-instance, swap with
 * Upstash Redis or a shared store.
 *
 * Returns true if the request is allowed, false if the limit is exceeded.
 */
import type { NextRequest } from "next/server";

/** Best-effort client IP for rate-limit keys (shared across all routes). */
export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "anon";
  return req.headers.get("x-real-ip")?.trim() || "anon";
}

const buckets = new Map<string, { count: number; resetAt: number }>();

// Periodically evict expired buckets to avoid memory growth.
let lastSweep = Date.now();
function sweep(now: number) {
  if (now - lastSweep < 5 * 60 * 1000) return; // sweep at most every 5 min
  lastSweep = now;
  for (const [k, v] of buckets) {
    if (v.resetAt <= now) buckets.delete(k);
  }
}

export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  sweep(now);
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Single-instance Node deployment: the in-memory limiter above is the source of
// truth. rateLimitDurable stays async so call sites don't change.
// ponytail: in-memory limiter; back this with Redis/KV here if you ever run multiple instances.
export async function rateLimitDurable(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  return rateLimit(key, maxRequests, windowMs);
}
