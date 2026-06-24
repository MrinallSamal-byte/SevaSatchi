// Shared live web-search helper (DuckDuckGo HTML, no API key). Server-only.
// Used by /api/search and the real-time scan pipeline so curation + the
// official-source-first ordering live in one place.

export type WebResult = {
  title: string;
  url: string;
  snippet: string;
  host: string;
  date: string | null;
  official: boolean;
};

type RawSearchItem = {
  url: string;
  name: string;
  snippet: string;
  host_name: string;
  date?: string;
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
const cache = new Map<string, { at: number; results: WebResult[] }>();

/**
 * Live web search biased toward official Government of India sources, with
 * official .gov.in/.nic.in results surfaced first. Cached for 15 min and bounded
 * by an 8s timeout. Throws if the upstream is unavailable (callers degrade).
 */
export async function webSearch(query: string, num = 8): Promise<WebResult[]> {
  const n = Math.min(10, Math.max(3, num));
  const cacheKey = `${query}::${n}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.results;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query + " India government official scheme")}`;
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    if (!res.ok) {
      throw new Error(`DDG search returned status ${res.status}`);
    }
    const html = await res.text();
    const results: WebResult[] = [];
    const blocks = html.split('<div class="result results_links results_links_deep web-result');
    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i];
      
      const titleMatch = block.match(/class="result__a"[^>]*>([\s\S]*?)<\/a>/);
      const urlMatch = block.match(/class="result__a"[^>]*href="([^"]+)"/) || block.match(/href="([^"]+)"/);
      const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
      
      if (titleMatch && urlMatch) {
        const title = titleMatch[1].replace(/<[^>]+>/g, "").trim();
        const rawUrl = urlMatch[1];
        let targetUrl = rawUrl;
        if (rawUrl.includes("uddg=")) {
          const parts = rawUrl.split("uddg=");
          if (parts[1]) {
            targetUrl = decodeURIComponent(parts[1].split("&")[0]);
          }
        }
        if (targetUrl.startsWith("//")) {
          targetUrl = "https:" + targetUrl;
        }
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
    const ranked = [...official, ...others].slice(0, n);

    cache.set(cacheKey, { at: Date.now(), results: ranked });
    if (cache.size > 100) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
    return ranked;
  } catch (err) {
    console.error("DDG web search error:", err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
