"use client";

import { useState } from "react";
import {
  Search,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Globe,
  Sparkles,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearch, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const QUICK_QUERIES_EN = [
  "Latest scholarships 2025",
  "New welfare schemes this month",
  "Govt jobs for 10th pass",
];
const QUICK_QUERIES_HI = [
  "नई छात्रवृत्ति 2025",
  "इस माह की नई कल्याण योजना",
  "10वीं पास के लिए सरकारी नौकरी",
];

export function SearchPanel() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const r = await fetchSearch(clean, 8);
      setResults(r);
    } catch {
      setError(
        lang === "hi"
          ? "अभी खोज नहीं हो पा रही। कृपया थोड़ी देर बाद कोशिश करें।"
          : "Search isn't working right now. Please try again shortly."
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const quick = lang === "hi" ? QUICK_QUERIES_HI : QUICK_QUERIES_EN;

  return (
    <section id="live-search" className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="rounded-3xl border border-border bg-gradient-to-br from-secondary/60 to-card p-5 sm:p-7">
        <div className="mb-4 flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-saffron-gradient text-white" aria-hidden>
            <Globe className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
              {t("Find the newest schemes online", "नई योजनाएँ ऑनलाइन खोजें", lang)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(
                "Live search across the web for the latest scholarships, welfare schemes and jobs.",
                "नई छात्रवृत्ति, कल्याण योजना और नौकरियों के लिए लाइव वेब खोज।",
                lang
              )}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(q);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("e.g. scholarship for SC students 2025", "जैसे SC छात्रों के लिए छात्रवृत्ति 2025", lang)}
              className="touch-lg h-12 rounded-xl border-border pl-9 text-base"
              aria-label={t("Search the web", "वेब पर खोजें", lang)}
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="touch-lg h-12 gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
            {t("Search", "खोजें", lang)}
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {quick.map((qq, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setQ(qq);
                run(qq);
              }}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-secondary/50"
            >
              {qq}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {searched && !loading && !error && results.length === 0 && (
          <p className="mt-4 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            {t("No results found. Try different words.", "कोई परिणाम नहीं। अलग शब्दों से कोशिश करें।", lang)}
          </p>
        )}

        {results.length > 0 && (
          <ul className="mt-4 space-y-2">
            {results.map((r, i) => (
              <li key={i}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground" aria-hidden>
                    <ExternalLink className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary">
                        {r.title}
                      </span>
                      {r.official && (
                        <Badge className="shrink-0 gap-0.5 bg-accent/15 px-1.5 py-0 text-[10px] font-semibold text-accent hover:bg-accent/15">
                          <ShieldCheck className="h-3 w-3" aria-hidden /> {t("Official", "आधिकारिक", lang)}
                        </Badge>
                      )}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-xs text-muted-foreground">
                      {r.snippet}
                    </span>
                    <span className="mt-1 block text-[11px] font-medium text-primary/80">
                      {r.host}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
