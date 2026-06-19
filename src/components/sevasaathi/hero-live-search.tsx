"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  ExternalLink,
  ShieldCheck,
  X,
  ArrowRight,
  Globe,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearchLive, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 650;

/**
 * Hero live-search box. As the user types (debounced, ≥3 chars), it fires a
 * real-time web search and shows results in a dropdown. No static options.
 * Also scrolls to the live-search section for the full results list.
 */
export function HeroLiveSearch() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const activeRef = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Debounce raw input → debouncedQ. Open the dropdown once typing starts.
  useEffect(() => {
    const clean = q.trim();
    if (clean.length < MIN_CHARS) {
      setDebouncedQ("");
      setResults([]);
      setLoading(false);
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }
    setOpen(true);
    const id = setTimeout(() => setDebouncedQ(clean), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [q]);

  // Fire the live web search when debouncedQ changes.
  useEffect(() => {
    if (!debouncedQ) return;
    let cancelled = false;
    activeRef.current = debouncedQ;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    setLoading(true);
    (async () => {
      try {
        const r = await fetchSearchLive(debouncedQ, 6, ac.signal);
        if (cancelled || activeRef.current !== debouncedQ) return;
        setResults(r);
      } catch (e) {
        if (cancelled || ac.signal.aborted) return;
        console.error("[hero-live-search]", e);
        setResults([]);
      } finally {
        if (!cancelled && activeRef.current === debouncedQ) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQ]);

  // Close dropdown on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const clear = () => {
    setQ("");
    setDebouncedQ("");
    setResults([]);
    setLoading(false);
    setOpen(false);
    abortRef.current?.abort();
  };

  const browseFull = () => {
    setOpen(false);
    document.getElementById("live-search")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div ref={wrapRef} className="relative mt-5 flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/60"
          aria-hidden
        />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => {
            if (q.trim().length >= MIN_CHARS) setOpen(true);
          }}
          placeholder={t(
            "Search the live web — type anything",
            "लाइव वेब पर खोजें — कुछ भी लिखें",
            lang
          )}
          className="touch-lg h-12 rounded-xl border-0 bg-white pl-10 pr-10 text-base text-foreground shadow-lg placeholder:text-foreground/50"
          aria-label={t("Search the live web as you type", "टाइप करते ही लाइव वेब पर खोजें", lang)}
          autoComplete="off"
          inputMode="search"
          enterKeyHint="search"
        />
        {q && (
          <button
            type="button"
            onClick={clear}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
            aria-label={t("Clear search", "खोज साफ़ करें", lang)}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}

        {/* Live results dropdown */}
        {open && debouncedQ.length >= MIN_CHARS && (
          <div
            className="scroll-slim absolute z-30 mt-2 max-h-[60vh] w-full overflow-y-auto rounded-xl border border-border bg-card shadow-2xl"
            role="listbox"
            aria-label={t("Live search results", "लाइव खोज परिणाम", lang)}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-border bg-secondary/60 px-3 py-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-primary" aria-hidden />
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                    {t("Searching the web…", "वेब पर खोज रहे हैं…", lang)}
                  </>
                ) : (
                  <>
                    {t("Live web results for", "लाइव वेब परिणाम", lang)}{" "}
                    <span className="text-foreground">“{debouncedQ}”</span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-1 hover:bg-secondary"
                aria-label={t("Close results", "परिणाम बंद करें", lang)}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>

            {results.length === 0 && !loading ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                {t(
                  `No live results yet. Try more specific words.`,
                  `अभी कोई लाइव परिणाम नहीं। थोड़े और शब्द लिखें।`,
                  lang
                )}
              </p>
            ) : (
              <ul className="py-1">
                {results.map((r, i) => (
                  <li key={i}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start gap-3 px-3 py-2.5 transition-colors hover:bg-secondary/50"
                    >
                      <span
                        className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"
                        aria-hidden
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="line-clamp-1 text-sm font-semibold text-foreground">
                            {r.title}
                          </span>
                          {r.official && (
                            <Badge className="shrink-0 gap-0.5 bg-accent/15 px-1.5 py-0 text-[10px] font-semibold text-accent hover:bg-accent/15">
                              <ShieldCheck className="h-3 w-3" aria-hidden />{" "}
                              {t("Official", "आधिकारिक", lang)}
                            </Badge>
                          )}
                        </span>
                        <span className="mt-0.5 block line-clamp-1 text-xs text-muted-foreground">
                          {r.snippet}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-medium text-primary/80">
                          {r.host}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={browseFull}
              className="block w-full border-t border-border bg-secondary/40 px-3 py-2.5 text-center text-xs font-semibold text-primary hover:bg-secondary/70"
            >
              {t("See full results & refine", "पूरे परिणाम देखें और बदलें", lang)} →
            </button>
          </div>
        )}
      </div>

      <Button
        onClick={browseFull}
        className="touch-lg h-12 gap-2 rounded-xl bg-foreground px-5 font-bold text-background hover:bg-foreground/90"
      >
        {t("Browse all", "सभी देखें", lang)}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
    </div>
  );
}
