"use client";

import { useEffect, useState } from "react";
import { Newspaper, ShieldCheck, ExternalLink } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { WebResult } from "@/lib/websearch";

/** Live strip of the latest official scheme/scholarship news. Hides if empty. */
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
        /* hide */
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || items.length === 0) return null;

  return (
    <section id="news" className="mx-auto w-full max-w-4xl scroll-mt-32 px-4 py-8">
      <div className="mb-3 flex items-center gap-2">
        <Newspaper className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="font-serif text-xl font-bold text-foreground">{tt("Latest updates", "नवीनतम अपडेट")}</h2>
      </div>
      <ul className="space-y-2">
        {items.map((n, i) => (
          <li key={i} className="rounded-lg border border-border bg-card p-3">
            <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary hover:underline">
              {n.official && <ShieldCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden />}
              {n.title}
              <ExternalLink className="ml-1 inline h-3 w-3" aria-hidden />
            </a>
            {n.snippet && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.snippet}</p>}
            <p className="mt-0.5 text-[11px] text-muted-foreground">{n.host}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
