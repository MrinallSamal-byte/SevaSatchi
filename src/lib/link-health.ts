// Periodic portal-link health checks. Server-only.
//
// Scheme.portalUrl points at an external government portal; those move and die
// over time (the AICTE Pragati 404 was exactly this). This sweep re-checks each
// link through the SSRF guard and records applyLinkHealth = ok|broken|unknown,
// so the UI can fall back to myScheme for broken ones and admins can fix them.

import { db } from "@/lib/db";
import { safeFetch, SsrfError } from "@/lib/safe-fetch";

export type LinkStatus = "ok" | "broken" | "unknown";

// Browser-like headers: many government portals 403 a header-less server fetch,
// which must NOT be mistaken for a dead link.
const CHECK_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,*/*",
};

/**
 * Reachability of one URL. HEAD first (cheap); many portals reject HEAD or
 * bot-block it, so confirm with GET before judging. Only a genuine 404/410 (or
 * an SSRF block) is "broken" — 401/403/429/5xx/timeout mean the site exists but
 * blocked/throttled our bot, which we record as "unknown", never "broken".
 */
export async function checkUrl(url: string): Promise<LinkStatus> {
  try {
    const res = await safeFetch(url, { method: "HEAD", headers: CHECK_HEADERS, timeoutMs: 8000, maxRedirects: 4 });
    if (res.status >= 200 && res.status < 400) return "ok";
  } catch (e) {
    if (e instanceof SsrfError) return "broken";
  }
  try {
    const res = await safeFetch(url, { method: "GET", headers: CHECK_HEADERS, timeoutMs: 10000, maxRedirects: 4 });
    if (res.status >= 200 && res.status < 400) return "ok";
    if (res.status === 404 || res.status === 410) return "broken"; // genuinely gone
    return "unknown"; // 401/403/429/5xx — exists but blocked us
  } catch (e) {
    if (e instanceof SsrfError) return "broken";
    return "unknown"; // network / timeout
  }
}

/**
 * Re-check every scheme portal link and persist its health. Sequential and
 * gentle (a handful of links). ponytail: sequential HEAD sweep; add a small
 * concurrency limit here if the catalog ever grows past a few hundred schemes.
 */
export async function sweepLinkHealth(
  limit = 500
): Promise<{ checked: number; ok: number; broken: number; unknown: number; brokenUrls: string[] }> {
  const schemes = await db.scheme.findMany({ select: { id: true, portalUrl: true }, take: limit });
  let ok = 0;
  let broken = 0;
  let unknown = 0;
  const brokenUrls: string[] = [];
  for (const s of schemes) {
    const status = await checkUrl(s.portalUrl);
    if (status === "ok") ok++;
    else if (status === "broken") {
      broken++;
      brokenUrls.push(s.portalUrl);
    } else unknown++;
    await db.scheme.update({ where: { id: s.id }, data: { applyLinkHealth: status } });
  }
  return { checked: schemes.length, ok, broken, unknown, brokenUrls };
}
