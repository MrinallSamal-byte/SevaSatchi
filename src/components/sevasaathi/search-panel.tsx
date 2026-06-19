"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Globe,
  X,
  Sparkles,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearchLive, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Minimum query length before we hit the web (avoids noise + API cost).
const MIN_CHARS = 3;
// Debounce window: how long after the user stops typing before we search.
const DEBOUNCE_MS = 650;

export function SearchPanel() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Tracks the query currently shown, so stale async results can't overwrite
  // newer ones.
  const activeQueryRef = useRef<string>("");
  const abortRef = useRef<AbortController | null>(null);

  // Debounce the raw input → debouncedQ. Clearing the box clears everything.
  useEffect(() => {
    const clean = q.trim();
    if (clean.length < MIN_CHARS) {
      setDebouncedQ("");
      setResults([]);
      setError(null);
      setLoading(false);
      // Cancel any in-flight request.
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }
    const id = setTimeout(() => setDebouncedQ(clean), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [q]);

  // Whenever debouncedQ changes (and is long enough), fire a live web search.
  useEffect(() => {
    if (!debouncedQ) return;
    let cancelled = false;
    activeQueryRef.current = debouncedQ;

    // Abort the previous in-flight request if any.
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
        if (cancelled || ac.signal.aborted) return; // superseded or aborted
        console.error("[live-search]", e);
        setError(
          lang === "hi"
            ? "अभी खोज नहीं हो पा रही। कृपया थोड़ी देर बाद कोशिश करें।"
            : "Search isn't working right now. Please try again shortly."
        );
        setResults([]);
      } finally {
        if (!cancelled && activeQueryRef.current === debouncedQ) {
          setLoading(false);
        }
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
    <section id="live-search" className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="rounded-3xl border border-border bg-gradient-to-br from-secondary/60 to-card p-5 sm:p-7">
        <div className="mb-4 flex items-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-saffron-gradient text-white" aria-hidden>
            <Globe className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
              {t("Search the live web", "लाइव वेब पर खोजें", lang)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(
                "Type anything — results appear live from across the web as you type.",
                "कुछ भी लिखें — जैसे-जैसे टाइप करेंगे, परिणाम लाइव वेब से आते जाएँगे।",
                lang
              )}
            </p>
          </div>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/60"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(
              "e.g. scholarship for SC students 2025",
              "जैसे SC छात्रों के लिए छात्रवृत्ति 2025",
              lang
            )}
            className="touch-lg h-12 rounded-xl border-border pl-10 pr-10 text-base"
            aria-label={t("Search the web as you type", "टाइप करते ही वेब पर खोजें", lang)}
            autoComplete="off"
            inputMode="search"
            enterKeyHint="search"
          />
          {/* Clear button */}
          {q && (
            <button
              type="button"
              onClick={clear}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label={t("Clear search", "खोज साफ़ करें", lang)}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}

          {/* Live status line under the input */}
          {showingResults && (
            <div className="mt-2 flex items-center gap-2 px-1 text-xs text-muted-foreground">
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
                  {t("Searching the web for", "वेब पर खोज रहे हैं", lang)}{" "}
                  <span className="font-semibold text-foreground">“{debouncedQ}”</span>…
                </>
              ) : results.length > 0 ? (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden />
                  {t(
                    `${results.length} live results for`,
                    `${results.length} लाइव परिणाम`,
                    lang
                  )}{" "}
                  <span className="font-semibold text-foreground">“{debouncedQ}”</span>
                </>
              ) : null}
            </div>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {emptyState && (
          <p className="mt-4 rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
            {t(
              `No live results for “${debouncedQ}”. Try different words.`,
              `“${debouncedQ}” के लिए कोई लाइव परिणाम नहीं। अलग शब्दों से कोशिश करें।`,
              lang
            )}
          </p>
        )}

        {results.length > 0 && (
          <ul className="mt-4 space-y-2" aria-live="polite">
            {results.map((r, i) => (
              <li key={i}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <span
                    className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"
                    aria-hidden
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-primary">
                        {r.title}
                      </span>
                      {r.official && (
                        <Badge className="shrink-0 gap-0.5 bg-accent/15 px-1.5 py-0 text-[10px] font-semibold text-accent hover:bg-accent/15">
                          <ShieldCheck className="h-3 w-3" aria-hidden />{" "}
                          {t("Official", "आधिकारिक", lang)}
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
