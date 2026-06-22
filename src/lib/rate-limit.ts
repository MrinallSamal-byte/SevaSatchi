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

// --- Durable (multi-instance) rate limiting ---------------------------------
//
// In-memory buckets reset on every deploy and don't share state across
// instances. When REDIS_URL is configured we use an atomic INCR+EXPIRE window
// in Redis so limits hold across the whole fleet. Without Redis (e.g. local
// dev) this transparently falls back to the in-memory limiter above.

type RedisLike = {
  incr: (k: string) => Promise<number>;
  pexpire: (k: string, ms: number) => Promise<unknown>;
};

let redis: RedisLike | null | undefined; // undefined = not yet initialised

async function getRedis(): Promise<RedisLike | null> {
  if (redis !== undefined) return redis;
  const url = process.env.REDIS_URL;
  if (!url) {
    redis = null;
    return null;
  }
  try {
    const mod = await import("ioredis");
    const Redis = (mod.default ?? mod) as unknown as new (u: string) => RedisLike;
    redis = new Redis(url);
  } catch (e) {
    console.warn("[rate-limit] Redis unavailable, using in-memory limiter", e);
    redis = null;
  }
  return redis;
}

/**
 * Durable rate limit. Returns true if allowed. Uses Redis when configured,
 * otherwise the in-memory limiter. Safe to await in API routes.
 */
export async function rateLimitDurable(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<boolean> {
  const r = await getRedis();
  if (!r) return rateLimit(key, maxRequests, windowMs);
  try {
    const rkey = `rl:${key}`;
    const count = await r.incr(rkey);
    if (count === 1) await r.pexpire(rkey, windowMs);
    return count <= maxRequests;
  } catch {
    return rateLimit(key, maxRequests, windowMs);
  }
}
