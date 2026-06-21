// Background ingestion. Server-only.
//
// The hybrid strategy: this runs on a schedule (mini-services cron) to keep a
// fresh, broad pool of candidate schemes/jobs in the database so the default
// browse is INSTANT and continuously fresh. The on-demand /api/scan is the live
// "wow" path for rare/fresh queries.
//
// For each official Source it searches for candidate pages, fetches them
// through the SSRF guard, sanitises the HTML to text (never trusted as markup),
// and stores SchemeCandidate rows for review/promotion. AI extraction of
// structured fields is layered on when the AI backend is configured; without
// it, candidates are still captured (lower confidence) so the run is resilient.

import { db } from "@/lib/db";
import { webSearch } from "@/lib/websearch";
import { safeFetch } from "@/lib/safe-fetch";
import { htmlToText, oneLine } from "@/lib/sanitize";

export type IngestSummary = {
  sources: number;
  candidates: number;
  errors: number;
  startedAt: string;
  finishedAt: string;
};

export async function runOnce(opts: { maxSources?: number; perSource?: number } = {}): Promise<IngestSummary> {
  const startedAt = new Date();
  const sources = await db.source.findMany({
    where: { enabled: true },
    take: opts.maxSources ?? 8,
    orderBy: { lastCrawledAt: "asc" },
  });
  let candidates = 0;
  let errors = 0;

  for (const src of sources) {
    try {
      const found = await webSearch(`site:${src.host} scheme eligibility apply`, opts.perSource ?? 4);
      for (const r of found) {
        try {
          const res = await safeFetch(r.url, { timeoutMs: 8000, maxRedirects: 3 });
          const html = await res.text();
          const text = htmlToText(html, 3000);
          await db.schemeCandidate.create({
            data: {
              sourceId: src.id,
              sourceUrl: r.url,
              title: oneLine(r.title),
              category: "welfare",
              rawText: text,
              extracted: "{}",
              confidence: r.official ? 0.5 : 0.2,
              status: "pending",
            },
          });
          candidates++;
        } catch {
          errors++;
        }
      }
      await db.source.update({
        where: { id: src.id },
        data: { lastCrawledAt: new Date(), lastStatus: "ok" },
      });
    } catch {
      errors++;
      await db.source.update({
        where: { id: src.id },
        data: { lastCrawledAt: new Date(), lastStatus: "error" },
      });
    }
  }

  return {
    sources: sources.length,
    candidates,
    errors,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
  };
}
