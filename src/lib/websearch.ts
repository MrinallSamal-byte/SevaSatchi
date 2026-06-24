// Shared live web-search helper (DuckDuckGo HTML, no API key). Server-only.
// Used by /api/search, /api/news and the real-time scan pipeline so curation +
// the official-source-first ordering live in one place.

export type WebResult = {
  title: string;
  url: string;
  snippet: string;
  host: string;
  date: string | null;
  official: boolean;
};

const OFFICIAL_RE = /gov\.in|nic\.in|\.gov\b|mygov|niti|pib|india\.gov/i;

export function isOfficialHost(host: string): boolean {
  return OFFICIAL_RE.test(host || "");
}

// Shared, process-wide result cache so identical queries (notably the fixed
// /api/news query rendered on every home load) hit the upstream once per window
// instead of once per visitor — which also avoids DDG rate-limiting the scraper.
const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8_000;
const MAX_ATTEMPTS = 3;
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const cache = new Map<string, { at: number; results: WebResult[] }>();

/**
 * One DDG fetch + parse attempt. Returns [] on anything that is NOT a real 200:
 * DDG throttles with HTTP 202 (a 2xx, so res.ok is true) serving a challenge
 * page with no results. Returning [] signals the caller to RETRY rather than
 * caching the challenge page as "no results" (the old silent-empty bug).
 */
async function fetchResultsOnce(query: string, n: number): Promise<WebResult[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query + " India government official scheme")}`;
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "text/html" },
    });
    if (res.status !== 200) return []; // 202 throttle / 403 / 5xx -> caller retries
    const html = await res.text();
    const results: WebResult[] = [];
    const blocks = html.split('<div class="result results_links results_links_deep web-result');
    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i];
      const titleMatch = block.match(/class="result__a"[^>]*>([\s\S]*?)<\/a>/);
      const urlMatch =
        block.match(/class="result__a"[^>]*href="([^"]+)"/) || block.match(/href="([^"]+)"/);
      const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
      if (titleMatch && urlMatch) {
        const title = titleMatch[1].replace(/<[^>]+>/g, "").trim();
        const rawUrl = urlMatch[1];
        let targetUrl = rawUrl;
        if (rawUrl.includes("uddg=")) {
          const parts = rawUrl.split("uddg=");
          if (parts[1]) targetUrl = decodeURIComponent(parts[1].split("&")[0]);
        }
        if (targetUrl.startsWith("//")) targetUrl = "https:" + targetUrl;
        const snippet = snippetMatch ? snippetMatch[1].replace(/<[^>]+>/g, "").trim() : "";
        let host = "";
        try {
          host = new URL(targetUrl).hostname;
        } catch {}
        if (!host) continue; // skip results whose decoded target URL won't parse
        results.push({
          title,
          url: targetUrl,
          snippet,
          host,
          date: null,
          official: isOfficialHost(host),
        });
      }
    }
    const official = results.filter((r) => r.official);
    const others = results.filter((r) => !r.official);
    return [...official, ...others].slice(0, n);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Live web search biased toward official Government of India sources (official
 * .gov.in/.nic.in results first). Cached 15 min. DDG throttles intermittently
 * (HTTP 202) — we retry with backoff so a transient throttle doesn't surface as
 * "no results". Throws only if every attempt is throttled (callers degrade).
 */
export async function webSearch(query: string, num = 8): Promise<WebResult[]> {
  const n = Math.min(10, Math.max(3, num));
  const cacheKey = `${query}::${n}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.results;

  let lastErr: unknown;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const ranked = await fetchResultsOnce(query, n);
      if (ranked.length > 0) {
        cache.set(cacheKey, { at: Date.now(), results: ranked });
        if (cache.size > 100) {
          const oldest = cache.keys().next().value;
          if (oldest) cache.delete(oldest);
        }
        return ranked;
      }
    } catch (err) {
      lastErr = err; // network / timeout — retry
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1))); // backoff
    }
  }
  console.error("DDG web search unavailable after retries:", lastErr);
  throw new Error("Live web search is temporarily unavailable (throttled).");
}
