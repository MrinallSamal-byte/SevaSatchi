"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X, Globe, Loader2, ShieldCheck, ExternalLink } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { SchemeCard } from "@/components/sevasaathi/scheme-card";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  schemes: SerializedScheme[];
  loading: boolean;
  onAsk: (s: SerializedScheme, q?: string) => void;
  /** Controlled category filter (driven by the parent / intent chooser). */
  category: string;
  onCategoryChange: (c: string) => void;
  /** Controlled search query. */
  q: string;
  onQueryChange: (q: string) => void;
  liveActive?: boolean;
  onLiveActiveChange?: (v: boolean) => void;
};

const CATEGORIES = [
  { id: "all", en: "All", hi: "सभी" },
  { id: "scholarship", en: "Scholarships", hi: "छात्रवृत्ति" },
  { id: "welfare", en: "Welfare", hi: "कल्याण" },
  { id: "job", en: "Jobs & Skilling", hi: "रोज़गार व कौशल" },
] as const;

/**
 * Friendly, scannable card grid that replaces the dense directory table.
 * Big tap-target category chips, a plain search box, and result cards that
 * each show Name / Why / What you need / Deadline / Apply with progressive
 * disclosure. Filters can be driven externally (intent chooser) or here.
 */
export function SchemeResults({
  schemes,
  loading,
  onAsk,
  category: cat,
  onCategoryChange,
  q: query,
  onQueryChange,
  liveActive,
  onLiveActiveChange,
}: Props) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  // Only the state filter is local — category + query are controlled by the parent.
  const [stateFilter, setStateFilter] = useState<string>("all");

  const [liveResults, setLiveResults] = useState<any[] | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [localLiveActive, setLocalLiveActive] = useState(false);
  const isLiveActive = liveActive !== undefined ? liveActive : localLiveActive;
  const setIsLiveActive = onLiveActiveChange !== undefined ? onLiveActiveChange : setLocalLiveActive;

  const handleLiveSearch = useCallback(async () => {
    const clean = query.trim();
    if (!clean) return;
    setIsLiveActive(true);
    setLiveLoading(true);
    setLiveError(null);
    try {
      const { fetchSearch } = await import("@/lib/api");
      const results = await fetchSearch(clean, 8);
      setLiveResults(results);
    } catch (err) {
      console.error(err);
      setLiveError(
        lang === "hi"
          ? "लाइव वेब खोज अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।"
          : "Live web search is temporarily unavailable. Please try again shortly."
      );
    } finally {
      setLiveLoading(false);
    }
  }, [query, setIsLiveActive, lang, setLiveResults, setLiveLoading, setLiveError]);

  useEffect(() => {
    if (!isLiveActive) return;
    const clean = query.trim();
    if (!clean) {
      setLiveResults(null);
      return;
    }
    const timeoutId = setTimeout(() => {
      handleLiveSearch();
    }, 600);
    return () => clearTimeout(timeoutId);
  }, [query, isLiveActive, handleLiveSearch]);

  const states = useMemo(() => {
    const set = new Set<string>();
    for (const s of schemes) {
      if (s.state.toLowerCase().includes("all india")) continue;
      set.add(s.state);
    }
    return Array.from(set).sort();
  }, [schemes]);

  const rows = useMemo(() => {
    const ql = query.trim().toLowerCase();
    return schemes.filter((s) => {
      if (cat !== "all" && s.category !== cat) return false;
      if (stateFilter !== "all") {
        if (
          !s.state.toLowerCase().includes("all india") &&
          !s.state.toLowerCase().includes(stateFilter.toLowerCase())
        ) {
          return false;
        }
      }
      if (ql) {
        const hay = [s.title, s.titleHi ?? "", s.audience, s.ministry, s.benefit, s.state]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
  }, [schemes, cat, stateFilter, query]);

  const reset = () => {
    onCategoryChange("all");
    setStateFilter("all");
    onQueryChange("");
    setIsLiveActive(false);
    setLiveResults(null);
  };

  return (
    <section id="scheme-list" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Browse all help", "सारी सहायता देखें")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {tt(
            "Scholarships, welfare schemes and job-support programmes from official Government of India sources.",
            "भारत सरकार के आधिकारिक स्रोतों से छात्रवृत्ति, कल्याण योजनाएँ और रोज़गार-सहायता कार्यक्रम।"
          )}
        </p>
      </div>

      {/* Category chips — big tap targets */}
      <div className="mb-3 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onCategoryChange(c.id)}
            aria-pressed={cat === c.id}
            className={
              "min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors " +
              (cat === c.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary")
            }
          >
            {tt(c.en, c.hi)}
          </button>
        ))}
      </div>

      {/* Search + state */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => {
                onQueryChange(e.target.value);
                if (!e.target.value.trim()) {
                  setIsLiveActive(false);
                  setLiveResults(null);
                }
              }}
              placeholder={tt("Search e.g. scholarship, pension, e-Shram…", "खोजें जैसे छात्रवृत्ति, पेंशन, ई-श्रम…")}
              aria-label={tt("Search schemes", "योजना खोजें")}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm outline-none focus:border-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  onQueryChange("");
                  setIsLiveActive(false);
                  setLiveResults(null);
                }}
                aria-label={tt("Clear", "साफ़ करें")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleLiveSearch}
            disabled={!query.trim() || liveLoading}
            className="gov-btn h-11 inline-flex items-center gap-1 bg-primary text-primary-foreground px-4 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
          >
            <Globe className="h-4 w-4" />
            {tt("Do Live Internet Search", "लाइव इंटरनेट खोजें")}
          </button>
        </div>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="h-11 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
          aria-label={tt("Filter by state", "राज्य से फ़िल्टर करें")}
        >
          <option value="all">{tt("All states", "सभी राज्य")}</option>
          {states.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {query.trim() && (
        <div className="mb-4 flex items-center justify-between px-1 text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
            <input
              type="checkbox"
              checked={isLiveActive}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsLiveActive(checked);
                if (checked) {
                  handleLiveSearch();
                } else {
                  setLiveResults(null);
                }
              }}
              className="rounded border-border text-primary focus:ring-primary h-4 w-4"
            />
            <span>{tt("Search live internet instead of local directory", "स्थानीय निर्देशिका के बजाय लाइव इंटरनेट खोजें")}</span>
          </label>
        </div>
      )}

      {/* Results */}
      {isLiveActive ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <p className="text-sm font-bold text-accent flex items-center gap-1.5 uppercase tracking-wide">
              <Globe className="h-4 w-4" />
              {tt(`Live Web Results for "${query}"`, `"${query}" के लिए लाइव वेब परिणाम`)}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsLiveActive(false);
                setLiveResults(null);
              }}
              className="text-xs font-bold uppercase tracking-wider text-primary underline"
            >
              {tt("Back to Directory", "निर्देशिका पर वापस जाएँ")}
            </button>
          </div>
          {liveLoading ? (
            <div className="gov-section p-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {tt("Searching the live internet...", "लाइव इंटरनेट पर खोज जारी...")}
            </div>
          ) : liveError ? (
            <p className="border border-destructive bg-destructive/5 p-4 text-sm text-destructive">{liveError}</p>
          ) : !liveResults || liveResults.length === 0 ? (
            <p className="border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              {tt("No live results found. Try refining your query.", "कोई लाइव परिणाम नहीं मिले। कृपया खोज शब्द बदलें।")}
            </p>
          ) : (
            <ol className="space-y-2" aria-live="polite">
              {liveResults.map((r, i) => (
                <li key={i} className="border border-border bg-card">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 no-underline hover:bg-secondary"
                  >
                    <span className="flex items-center gap-2">
                      <span className="gov-mark shrink-0">{String(i + 1).padStart(2, "0")}</span>
                      <span className="line-clamp-1 text-sm font-semibold text-primary underline">
                        {r.title}
                      </span>
                      {r.official && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                          <ShieldCheck className="h-3 w-3" aria-hidden />
                          {tt("Official", "आधिकारिक")}
                        </span>
                      )}
                      <ExternalLink className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    </span>
                    <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                      {r.snippet}
                    </span>
                    <span className="mt-1 block text-[10px] text-muted-foreground">{r.host}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : loading ? (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label={tt("Loading schemes…", "योजनाएँ लोड हो रही हैं…")}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-md bg-muted" />
                <Skeleton className="h-4 w-24 bg-muted" />
              </div>
              <Skeleton className="mt-3 h-5 w-3/4 bg-muted" />
              <Skeleton className="mt-2 h-4 w-full bg-muted" />
              <Skeleton className="mt-1.5 h-4 w-5/6 bg-muted" />
              <Skeleton className="mt-4 h-9 w-full rounded-md bg-muted" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-sm text-foreground">
            {tt("No local schemes match your filters.", "आपके फ़िल्टर से कोई स्थानीय परिणाम नहीं मिला।")}
          </p>
          {query.trim() && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                {tt("Would you like to search the live internet for matching official portals?", "क्या आप मेल खाते आधिकारिक पोर्टल्स के लिए लाइव इंटरनेट पर खोजना चाहेंगे?")}
              </p>
              <button
                type="button"
                onClick={handleLiveSearch}
                className="gov-btn mt-3 inline-flex items-center gap-1.5 border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground no-underline hover:bg-primary/90"
              >
                <Globe className="h-4 w-4" />
                {tt("Do Live Internet Search", "लाइव इंटरनेट खोजें")}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={reset}
            className="mt-3 text-sm font-semibold text-primary hover:underline block mx-auto"
          >
            {tt("Clear filters", "फ़िल्टर हटाएँ")}
          </button>
        </div>
      ) : (
        <>
          {query.trim() && (
            <div className="mb-4 p-4 border border-accent/20 bg-accent/5 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-accent animate-pulse shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {tt("Looking for something else?", "कुछ और खोज रहे हैं?")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tt(
                      `Do a live internet search for "${query}" to find official portals across India.`,
                      `भारत भर में आधिकारिक पोर्टलों को खोजने के लिए "${query}" के लिए लाइव इंटरनेट खोज करें।`
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLiveSearch}
                className="gov-btn inline-flex items-center gap-1.5 bg-accent text-accent-foreground px-4 py-2 text-xs font-bold uppercase tracking-wide hover:bg-accent/90 shrink-0"
              >
                <Globe className="h-3.5 w-3.5" />
                {tt("Do Live Internet Search", "लाइव इंटरनेट खोजें")}
              </button>
            </div>
          )}
          <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
            {tt(`Showing ${rows.length} of ${schemes.length}`, `${schemes.length} में से ${rows.length} दिखाई जा रही हैं`)}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((s) => (
              <SchemeCard key={s.id} scheme={s} onAsk={onAsk} />
            ))}
          </div>
        </>
      )}

      <p className="mt-4 text-xs text-muted-foreground">
        {tt(
          "Source: respective ministries and official portals. Always verify details and deadlines on the official portal before applying.",
          "स्रोत: संबंधित मंत्रालय एवं आधिकारिक पोर्टल। आवेदन से पहले विवरण व अंतिम तिथि आधिकारिक पोर्टल पर अवश्य पुष्टि करें।"
        )}
      </p>
    </section>
  );
}
