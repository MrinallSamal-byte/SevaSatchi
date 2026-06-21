// Shared live web-search helper (z-ai web_search). Server-only.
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

/**
 * Live web search biased toward official Government of India sources, with
 * official .gov.in/.nic.in results surfaced first. Throws if the AI SDK is
 * unavailable (callers should catch and degrade gracefully).
 */
export async function webSearch(query: string, num = 8): Promise<WebResult[]> {
  const n = Math.min(10, Math.max(3, num));
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query + " India government official scheme")}`;
    const res = await fetch(url, {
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
  } catch (err) {
    console.error("DDG web search error:", err);
    throw err;
  }
}
