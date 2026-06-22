"use client";

import { useEffect, useState } from "react";
import { Newspaper, ShieldCheck, ExternalLink } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { WebResult } from "@/lib/websearch";
import { SectionPanel, PanelSkeleton, PanelEmpty } from "@/components/sevasaathi/section-panel";

/** Friendly publisher names for common official hosts (the live feed only
 * gives us a bare hostname). Falls back to the host otherwise. */
const SOURCE_NAMES: Record<string, string> = {
  "pib.gov.in": "Press Information Bureau",
  "scholarships.gov.in": "National Scholarships Portal",
  "myscheme.gov.in": "myScheme",
  "eshram.gov.in": "e-SHRAM",
  "pmvishwakarma.gov.in": "PM Vishwakarma",
  "umang.gov.in": "UMANG",
  "ncs.gov.in": "National Career Service",
  "india.gov.in": "National Portal of India",
  "mygov.in": "MyGov",
};

function sourceName(host: string): string {
  const h = (host || "").replace(/^www\./, "");
  return SOURCE_NAMES[h] ?? h;
}

/** Derive up to 3 topical tags from the item's actual title/snippet — never
 * invented, only surfaced when the content genuinely mentions the topic. */
const TAG_RULES: { re: RegExp; tag: string }[] = [
  { re: /vishwakarma/i, tag: "PM Vishwakarma" },
  { re: /\bmsme\b/i, tag: "MSME" },
  { re: /artisan/i, tag: "Artisan" },
  { re: /ayushman|pmjay/i, tag: "Ayushman Bharat" },
  { re: /scholarship|\bnsp\b|post[- ]?matric|pre[- ]?matric|nmms/i, tag: "Scholarship" },
  { re: /mudra/i, tag: "MUDRA" },
  { re: /pmkvy|skill/i, tag: "Skilling" },
  { re: /e[- ]?shram|unorganised|unorganized|\bworker/i, tag: "e-SHRAM" },
  { re: /pension|vaya vandana|\bnps\b/i, tag: "Pension" },
  { re: /\bhealth\b|insurance/i, tag: "Health" },
  { re: /farmer|kisan|agri/i, tag: "Agriculture" },
  { re: /housing|awas/i, tag: "Housing" },
];

function deriveTags(title: string, snippet: string): string[] {
  const hay = `${title} ${snippet}`;
  const tags: string[] = [];
  for (const { re, tag } of TAG_RULES) {
    if (re.test(hay) && !tags.includes(tag)) tags.push(tag);
    if (tags.length >= 3) break;
  }
  return tags;
}

/** Latest official scheme/scholarship updates (live web), styled as a card. */
export function NewsFeed() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [items, setItems] = useState<WebResult[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await fetch("/api/news");
        const d = await r.json();
        if (active) setItems(d.results ?? []);
      } catch {
        /* degrade quietly to the empty state */
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <SectionPanel
      id="news"
      icon={<Newspaper className="h-5 w-5 text-primary" aria-hidden />}
      title={tt("Latest official updates", "नवीनतम आधिकारिक अपडेट")}
    >
      {!loaded ? (
        <PanelSkeleton />
      ) : items.length === 0 ? (
        <PanelEmpty
          text={tt(
            "No updates available right now. Please check back later.",
            "अभी कोई अपडेट उपलब्ध नहीं। कृपया बाद में देखें।"
          )}
        />
      ) : (
        <ul className="scroll-slim max-h-[22rem] space-y-2.5 overflow-y-auto pr-1">
          {items.map((n, i) => {
            const tags = deriveTags(n.title, n.snippet);
            const dateStr = n.date
              ? new Date(n.date).toLocaleDateString(lang === "hi" ? "en-IN" : "en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : null;
            return (
              <li key={i} className="rounded-xl border border-border bg-card p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold leading-snug text-foreground">
                      {n.official && (
                        <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-accent" aria-hidden />
                      )}
                      {n.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{sourceName(n.host)}</p>
                  </div>
                  {dateStr && (
                    <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
                      {dateStr}
                    </span>
                  )}
                </div>
                {n.snippet && (
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {n.snippet}
                  </p>
                )}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <a
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline"
                  >
                    {tt("Source", "स्रोत")}
                    <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionPanel>
  );
}
