"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Globe,
  X,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearchLive, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 650;

export function SearchPanel() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const activeQueryRef = useRef<string>("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const clean = q.trim();
    if (clean.length < MIN_CHARS) {
      setDebouncedQ("");
      setResults([]);
      setError(null);
      setLoading(false);
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }
    const id = setTimeout(() => setDebouncedQ(clean), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    if (!debouncedQ) return;
    let cancelled = false;
    activeQueryRef.current = debouncedQ;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const r = await fetchSearchLive(debouncedQ, 8, ac.signal);
        if (cancelled || activeQueryRef.current !== debouncedQ) return;
        setResults(r);
      } catch (e) {
        if (cancelled || ac.signal.aborted) return;
        console.error("[live-search]", e);
        setError(
          lang === "hi"
            ? "अभी खोज उपलब्ध नहीं है। कृपया कुछ समय पश्चात पुनः प्रयास करें।"
            : "Search is temporarily unavailable. Please try again shortly."
        );
        setResults([]);
      } finally {
        if (!cancelled && activeQueryRef.current === debouncedQ) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, lang]);

  const clear = () => {
    setQ("");
    setDebouncedQ("");
    setResults([]);
    setError(null);
    setLoading(false);
    abortRef.current?.abort();
  };

  const showingResults = debouncedQ.length >= MIN_CHARS;
  const emptyState = showingResults && !loading && !error && results.length === 0;

  return (
    <section id="live-search" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 border-b-2 border-primary pb-2">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {t("Web Search of Official Sources", "आधिकारिक स्रोतों की वेब खोज", lang)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "Real-time search across the web. Results from .gov.in / .nic.in domains are marked as official.",
            "वेब पर वास्तविक समय खोज। .gov.in / .nic.in डोमेन के परिणाम आधिकारिक रूप से चिह्नित किए जाते हैं।",
            lang
          )}
        </p>
      </div>

      <div className="gov-section">
        <div className="gov-section-header">
          <p className="text-xs font-bold uppercase tracking-wide text-foreground">
            {t("Search Query", "खोज प्रश्न", lang)}
          </p>
        </div>
        <div className="p-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t(
                "Enter search terms — results will appear as you type",
                "खोज शब्द दर्ज करें — टाइप करते ही परिणाम दिखाई देंगे",
                lang
              )}
              className="h-11 border border-border bg-background pl-9 pr-9 text-sm"
              aria-label={t("Search the web as you type", "टाइप करते ही वेब पर खोजें", lang)}
              autoComplete="off"
              inputMode="search"
              enterKeyHint="search"
            />
            {q && (
              <button
                type="button"
                onClick={clear}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label={t("Clear search", "खोज साफ़ करें", lang)}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>

          {showingResults && (
            <div className="mt-2 flex items-center gap-2 px-1 text-xs text-muted-foreground">
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
                  {t("Searching official sources for", "आधिकारिक स्रोतों में खोज जारी", lang)}{" "}
                  <span className="font-semibold text-foreground">&ldquo;{debouncedQ}&rdquo;</span>…
                </>
              ) : results.length > 0 ? (
                <>
                  <Globe className="h-3.5 w-3.5 text-accent" aria-hidden />
                  {t(`${results.length} results for`, `${results.length} परिणाम`, lang)}{" "}
                  <span className="font-semibold text-foreground">&ldquo;{debouncedQ}&rdquo;</span>
                </>
              ) : null}
            </div>
          )}

          {error && (
            <p className="mt-3 border border-destructive bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          )}

          {emptyState && (
            <p className="mt-3 border border-border bg-background p-4 text-sm text-muted-foreground">
              {t(
                `No results found for “${debouncedQ}”. Please refine your search terms.`,
                `“${debouncedQ}” के लिए कोई परिणाम नहीं। कृपया खोज शब्द परिष्कृत करें।`,
                lang
              )}
            </p>
          )}

          {results.length > 0 && (
            <ol className="mt-3 space-y-1" aria-live="polite">
              {results.map((r, i) => (
                <li key={i} className="border border-border bg-card">
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 no-underline hover:bg-secondary"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="gov-mark shrink-0">{String(i + 1).padStart(2, "0")}</span>
                      <span className="line-clamp-1 text-sm font-semibold text-primary">
                        {r.title}
                      </span>
                      {r.official && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                          <ShieldCheck className="h-3 w-3" aria-hidden />
                          {t("Official", "आधिकारिक", lang)}
                        </span>
                      )}
                      <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" aria-hidden />
                    </span>
                    <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">
                      {r.snippet}
                    </span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">{r.host}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
