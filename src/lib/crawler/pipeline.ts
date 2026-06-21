// Real-time scan pipeline. Server-only.
//
// Streams a friendly, staged "scan" of official sources for a query:
//   understand → check verified records (instant) → search official websites
//   live → verify the official links are reachable → compile.
//
// It is resilient by design: the database stage always returns instantly, and
// the live web stage degrades gracefully (a clear message, not an empty screen)
// when the AI search backend or a portal is unavailable. Every external fetch
// goes through the SSRF guard.

import type { SerializedScheme } from "@/lib/scheme";
import { searchSchemesByText } from "@/lib/match";
import { webSearch, type WebResult } from "@/lib/websearch";
import { safeFetch, SsrfError } from "@/lib/safe-fetch";

export type ScanStageKey = "understand" | "database" | "websearch" | "verify" | "compile";

export type ScanResult = {
  kind: "scheme" | "web";
  title: string;
  url: string; // internal /schemes/<slug> or external official URL
  snippet: string;
  host: string | null;
  official: boolean;
  source: string;
  slug?: string;
  confidence?: number;
  reachable?: boolean;
};

export type ScanEvent =
  | { type: "stage"; key: ScanStageKey; en: string; hi: string; status: "running" | "done" | "error" }
  | { type: "log"; en: string; hi: string }
  | { type: "result"; result: ScanResult }
  | { type: "done"; count: number }
  | { type: "error"; en: string; hi: string };

function stage(key: ScanStageKey, en: string, hi: string, status: "running" | "done" | "error"): ScanEvent {
  return { type: "stage", key, en, hi, status };
}

/**
 * Run a streamed scan. Yields events the route forwards to the browser as SSE.
 * `schemes` is the already-serialized verified DB set (instant matches).
 */
export async function* runScan(
  query: string,
  schemes: SerializedScheme[]
): AsyncGenerator<ScanEvent> {
  const q = query.trim();
  let count = 0;

  // 1) Understand
  yield stage("understand", "Understanding your request", "आपका अनुरोध समझ रहे हैं", "running");
  yield { type: "log", en: `Looking for help related to “${q}”.`, hi: `“${q}” से संबंधित सहायता खोज रहे हैं।` };
  yield stage("understand", "Understanding your request", "आपका अनुरोध समझ रहे हैं", "done");

  // 2) Verified records (instant)
  yield stage("database", "Checking verified SevaSaathi records", "सत्यापित सेवासाथी रिकॉर्ड जाँच रहे हैं", "running");
  const dbMatches = searchSchemesByText(schemes, q, 6);
  for (const m of dbMatches) {
    count++;
    yield {
      type: "result",
      result: {
        kind: "scheme",
        title: m.scheme.title,
        url: `/schemes/${m.scheme.slug}`,
        slug: m.scheme.slug,
        snippet: m.scheme.benefit,
        host: null,
        official: true,
        source: "SevaSaathi (verified)",
        confidence: Math.min(1, m.score / 8),
      },
    };
  }
  yield {
    type: "log",
    en: `Found ${dbMatches.length} verified scheme(s) in our records.`,
    hi: `हमारे रिकॉर्ड में ${dbMatches.length} सत्यापित योजना(एँ) मिलीं।`,
  };
  yield stage("database", "Checking verified SevaSaathi records", "सत्यापित सेवासाथी रिकॉर्ड जाँच रहे हैं", "done");

  // 3) Live web search of official websites
  yield stage("websearch", "Checking official websites now", "अभी आधिकारिक वेबसाइट जाँच रहे हैं", "running");
  let web: WebResult[] = [];
  try {
    web = await webSearch(q, 8);
  } catch {
    yield stage("websearch", "Checking official websites now", "अभी आधिकारिक वेबसाइट जाँच रहे हैं", "error");
    yield {
      type: "log",
      en: "Live web search is unavailable right now — showing verified records only.",
      hi: "लाइव वेब खोज अभी उपलब्ध नहीं है — केवल सत्यापित रिकॉर्ड दिखा रहे हैं।",
    };
    yield { type: "done", count };
    return;
  }
  for (const w of web) {
    count++;
    yield {
      type: "result",
      result: {
        kind: "web",
        title: w.title,
        url: w.url,
        snippet: w.snippet,
        host: w.host,
        official: w.official,
        source: w.host,
      },
    };
  }
  yield {
    type: "log",
    en: `Found ${web.length} live result(s); official sources shown first.`,
    hi: `${web.length} लाइव परिणाम मिले; आधिकारिक स्रोत पहले दिखाए गए।`,
  };
  yield stage("websearch", "Checking official websites now", "अभी आधिकारिक वेबसाइट जाँच रहे हैं", "done");

  // 4) Verify the top official links are reachable (SSRF-guarded, best-effort)
  const toCheck = web.filter((w) => w.official).slice(0, 3);
  if (toCheck.length) {
    yield stage("verify", "Verifying official links are live", "आधिकारिक लिंक की जाँच कर रहे हैं", "running");
    for (const w of toCheck) {
      try {
        const res = await safeFetch(w.url, { method: "HEAD", timeoutMs: 6000, maxRedirects: 3 });
        yield {
          type: "log",
          en: res.ok ? `Verified live: ${w.host}` : `${w.host} responded ${res.status}`,
          hi: res.ok ? `लाइव सत्यापित: ${w.host}` : `${w.host} ने ${res.status} दिया`,
        };
      } catch (e) {
        const blocked = e instanceof SsrfError;
        yield {
          type: "log",
          en: blocked ? `Skipped unsafe link: ${w.host}` : `Could not reach ${w.host} right now`,
          hi: blocked ? `असुरक्षित लिंक छोड़ा: ${w.host}` : `${w.host} तक अभी नहीं पहुँच सके`,
        };
      }
    }
    yield stage("verify", "Verifying official links are live", "आधिकारिक लिंक की जाँच कर रहे हैं", "done");
  }

  yield { type: "done", count };
}
