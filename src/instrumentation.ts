// Next.js instrumentation — runs once at server startup.
// Fails fast in production if the deploy is misconfigured (dev secrets, no DB,
// console SMS, etc.) so insecure configurations never silently go live.

export async function register() {
  // Don't assert during `next build` (NODE_ENV is "production" then too); only
  // at real server startup.
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertProductionEnv } = await import("@/lib/env");
    assertProductionEnv();
  }
}
