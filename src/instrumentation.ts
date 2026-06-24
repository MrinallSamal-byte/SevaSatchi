// Next.js instrumentation — runs once at server startup.
// Fails fast in production if the deploy is misconfigured (dev secrets, no DB,
// console SMS, etc.) so insecure configurations never silently go live.

export async function register() {
  // Don't assert during `next build` (NODE_ENV is "production" then too); only
  // at real server startup.
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { assertProductionEnv } = await import("@/lib/env");
  assertProductionEnv();

  // Keep scheme portal links healthy over time: sweep on boot + once a day, so
  // dead links (like the AICTE 404) get flagged automatically. Single Node
  // instance only; off in dev unless ENABLE_LINK_CRON=1 so local restarts don't
  // hammer government portals. For multi-instance, use an external cron hitting
  // POST /api/jobs/check-links instead.
  const enabled =
    process.env.NODE_ENV === "production" || process.env.ENABLE_LINK_CRON === "1";
  const g = globalThis as unknown as { __linkCron?: boolean };
  if (enabled && !g.__linkCron) {
    g.__linkCron = true;
    const { sweepLinkHealth } = await import("@/lib/link-health");
    const run = () =>
      sweepLinkHealth().then(
        (s) => console.log("[link-health]", s),
        (e) => console.error("[link-health] sweep failed", e)
      );
    setTimeout(run, 30_000); // initial sweep shortly after boot
    setInterval(run, 24 * 60 * 60 * 1000); // then daily
  }
}
