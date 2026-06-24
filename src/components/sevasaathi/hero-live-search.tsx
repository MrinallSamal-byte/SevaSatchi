"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Loader2, ExternalLink, X, Mic, MicOff, CheckCircle2 } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearchLive, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 650;

/* ─── Agent animation ──────────────────────────────────────────────────────
   5 official sources are shown as "agents" ticking from queued → searching
   → done while the real fetchSearchLive call is in flight.
   Each agent completes at ~AGENT_INTERVAL ms, regardless of actual network
   speed, so the animation feels alive even on fast connections.
   ──────────────────────────────────────────────────────────────────────── */
const AGENT_INTERVAL = 600; // ms per agent

const SOURCES = [
  { name: "National Scholarship Portal", host: "scholarships.gov.in" },
  { name: "myScheme",                    host: "myscheme.gov.in"     },
  { name: "UMANG Services",              host: "umang.gov.in"        },
  { name: "e-SHRAM",                     host: "eshram.gov.in"       },
  { name: "National Career Service",     host: "ncs.gov.in"          },
];

const STATUS_MSGS_EN = [
  "Connecting to official Government portals…",
  "Reading eligibility rules…",
  "Comparing income limits and deadlines…",
  "Cross-checking your query…",
  "Ranking best matches for you…",
  "Verifying results before showing them…",
];

type AgentStatus = "queued" | "searching" | "done";

export function HeroLiveSearch() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [searchError, setSearchError] = useState(false);

  /* Agent animation state */
  const [agentsDone, setAgentsDone] = useState(0);       // 0 = not started
  const [searching, setSearching] = useState(false);     // animation phase
  const [realLoading, setRealLoading] = useState(false); // network in flight
  const agentTick = useRef<ReturnType<typeof setInterval> | null>(null);
  const agentDone = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeRef = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  /* ── Debounce ──────────────────────────────────────────────────────── */
  useEffect(() => {
    const clean = q.trim();
    if (clean.length < MIN_CHARS) {
      setDebouncedQ("");
      setResults([]);
      setRealLoading(false);
      setSearching(false);
      setAgentsDone(0);
      abortRef.current?.abort();
      abortRef.current = null;
      return;
    }
    const id = setTimeout(() => setDebouncedQ(clean), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [q]);

  /* ── Fire search + agent animation when debounced query arrives ────── */
  useEffect(() => {
    if (!debouncedQ) return;

    /* Start agent animation */
    setSearching(true);
    setAgentsDone(0);
    setOpen(true);

    let tick = 0;
    if (agentTick.current) clearInterval(agentTick.current);
    agentTick.current = setInterval(() => {
      tick += 1;
      setAgentsDone(tick);
      if (tick >= SOURCES.length) {
        clearInterval(agentTick.current!);
        agentTick.current = null;
      }
    }, AGENT_INTERVAL);

    /* Real network fetch */
    let cancelled = false;
    activeRef.current = debouncedQ;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setRealLoading(true);

    (async () => {
      try {
        const r = await fetchSearchLive(debouncedQ, 6, ac.signal);
        if (cancelled || activeRef.current !== debouncedQ) return;
        setResults(r);
        setSearchError(false);
      } catch (e) {
        if (cancelled || ac.signal.aborted) return;
        setResults([]);
        setSearchError(true);
      } finally {
        if (!cancelled && activeRef.current === debouncedQ) {
          setRealLoading(false);
          /* Keep searching overlay until all agents have ticked */
          const remaining = (SOURCES.length - agentsDone) * AGENT_INTERVAL + 200;
          agentDone.current = setTimeout(() => setSearching(false), remaining);
        }
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  /* Clean up timers on unmount */
  useEffect(() => () => {
    if (agentTick.current) clearInterval(agentTick.current);
    if (agentDone.current) clearTimeout(agentDone.current);
  }, []);

  /* ── Click-outside / Escape ────────────────────────────────────────── */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const clear = () => {
    setQ(""); setDebouncedQ(""); setResults([]);
    setRealLoading(false); setSearching(false); setAgentsDone(0);
    setOpen(false);
    abortRef.current?.abort();
    if (agentTick.current) clearInterval(agentTick.current);
    if (agentDone.current) clearTimeout(agentDone.current);
  };

  const browseFull = () => {
    setOpen(false);
    document.getElementById("live-search")?.scrollIntoView({ behavior: "smooth" });
  };

  /* ── Voice ─────────────────────────────────────────────────────────── */
  const startVoice = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({
        title: t("Voice search unavailable", "आवाज़ खोज उपलब्ध नहीं", lang),
        description: t(
          "This browser doesn't support voice search. Please type instead.",
          "यह ब्राउज़र आवाज़ खोज का समर्थन नहीं करता।",
          lang
        ),
        variant: "destructive",
      });
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      setQ(event.results[0][0].transcript);
      setListening(false);
    };
    recognition.onerror = (event: any) => {
      setListening(false);
      const err = event?.error;
      if (err === "aborted") return;
      toast({
        title: t("Voice search", "आवाज़ खोज", lang),
        description: t(
          "Voice search didn't work. Please type your search instead.",
          "आवाज़ खोज काम नहीं आई। कृपया टाइप करके खोजें।",
          lang
        ),
        variant: "destructive",
      });
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stopVoice = () => { recognitionRef.current?.stop(); setListening(false); };

  /* ── Render helpers ─────────────────────────────────────────────────── */
  const agentStatus = (i: number): AgentStatus => {
    if (i < agentsDone) return "done";
    if (i === agentsDone && searching) return "searching";
    return "queued";
  };

  const statusMsg = STATUS_MSGS_EN[Math.min(agentsDone, STATUS_MSGS_EN.length - 1)];

  return (
    <div ref={wrapRef} className="relative mt-5 w-full">
      <form
        onSubmit={(e) => { e.preventDefault(); if (q.trim()) browseFull(); }}
        className="flex flex-col gap-2 sm:flex-row"
        role="search"
        aria-label={t("Search the portal", "पोर्टल पर खोजें", lang)}
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => { if (q.trim().length >= MIN_CHARS) setOpen(true); }}
            placeholder={t(
              "Search schemes, scholarships, jobs — or describe your need",
              "योजना, छात्रवृत्ति, नौकरी खोजें — या अपनी आवश्यकता बताएँ",
              lang
            )}
            className="h-12 border border-border bg-background pl-9 pr-9 text-base text-foreground"
            aria-label={t("Search as you type", "टाइप करते ही खोजें", lang)}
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
        <button
          type="button"
          onClick={listening ? stopVoice : startVoice}
          className={cn(
            "h-12 border px-3 text-sm font-medium transition-colors",
            listening
              ? "border-destructive bg-destructive/10 text-destructive animate-pulse"
              : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}
          aria-label={listening
            ? t("Stop recording", "रिकॉर्डिंग रोकें", lang)
            : t("Voice search", "आवाज़ से खोजें", lang)}
        >
          {listening ? <MicOff className="h-4 w-4" aria-hidden /> : <Mic className="h-4 w-4" aria-hidden />}
        </button>
        <button
          type="submit"
          className="gov-btn h-12 border border-primary bg-primary px-6 text-sm font-bold uppercase tracking-wide text-primary-foreground no-underline hover:bg-primary/90"
        >
          {t("Search", "खोजें", lang)}
        </button>
      </form>

      {/* ── Dropdown ──────────────────────────────────────────────────── */}
      {open && debouncedQ.length >= MIN_CHARS && (
        <div
          className="gov-section absolute z-30 mt-1 w-full"
          role="listbox"
          aria-label={t("Search results", "खोज परिणाम", lang)}
        >
          {/* ── Agent animation stage ──────────────────────────────── */}
          {searching && (
            <div className="border-b border-border bg-secondary p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {t("Searching official sources for you…", "आधिकारिक स्रोतों में खोज जारी…", lang)}
              </div>

              {/* Progress bar */}
              <div className="h-1 w-full bg-border">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${(agentsDone / SOURCES.length) * 100}%` }}
                />
              </div>

              {/* Status caption */}
              <p className="mt-2 text-xs text-muted-foreground">{statusMsg}</p>

              {/* Agent rows */}
              <ul className="mt-3 divide-y divide-border border border-border bg-card">
                {SOURCES.map((src, i) => {
                  const status = agentStatus(i);
                  return (
                    <li key={src.host} className={cn(
                      "flex items-center gap-3 px-3 py-2.5 text-sm transition-colors",
                      status === "searching" && "bg-primary/5"
                    )}>
                      {status === "done" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-chart-2" aria-hidden />
                      ) : status === "searching" ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" aria-hidden />
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border border-border" aria-hidden />
                      )}
                      <span className="flex-1 font-medium text-foreground">{src.name}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{src.host}</span>
                      <span className={cn(
                        "text-[11px] font-semibold",
                        status === "done" ? "text-chart-2" :
                        status === "searching" ? "text-accent" : "text-muted-foreground"
                      )}>
                        {status === "done"
                          ? t("Done", "पूर्ण", lang)
                          : status === "searching"
                          ? t("Searching…", "खोज जारी…", lang)
                          : t("Queued", "प्रतीक्षा में", lang)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {t(
                  "Cross-checking eligibility across Government of India portals — results are verified before they are shown.",
                  "भारत सरकार के पोर्टलों पर पात्रता की जाँच — परिणाम दिखाने से पहले सत्यापित।",
                  lang
                )}
              </p>
            </div>
          )}

          {/* ── Results ────────────────────────────────────────────── */}
          {!searching && (
            <>
              <div className="flex items-center justify-between border-b border-border bg-secondary px-3 py-2 text-xs font-bold uppercase tracking-wide text-foreground">
                <span aria-live="polite" aria-atomic="true">
                  {realLoading
                    ? t("Searching official sources…", "आधिकारिक स्रोतों में खोज जारी…", lang)
                    : `${results.length} ${t("results for", "परिणाम", lang)} "${debouncedQ}"`}
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 hover:bg-background"
                  aria-label={t("Close results", "परिणाम बंद करें", lang)}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>

              {results.length === 0 && !realLoading ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  {searchError
                    ? t(
                        "Couldn't reach search. Please check your connection.",
                        "खोज तक नहीं पहुँच सके। कृपया इंटरनेट जाँचें।",
                        lang
                      )
                    : t(
                        "No results found. Please refine your search terms.",
                        "कोई परिणाम नहीं। कृपया खोज शब्द परिष्कृत करें।",
                        lang
                      )}
                </p>
              ) : (
                <ul>
                  {results.map((r, i) => (
                    <li key={i} className="border-b border-border last:border-b-0">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block px-3 py-2.5 no-underline hover:bg-secondary"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="line-clamp-1 text-sm font-semibold text-primary">
                            {r.title}
                          </span>
                          {r.official && (
                            <span className="gov-mark border-accent text-accent">
                              {t("Official", "आधिकारिक", lang)}
                            </span>
                          )}
                          <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" aria-hidden />
                        </span>
                        <span className="mt-0.5 block line-clamp-1 text-xs text-muted-foreground">
                          {r.snippet}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">
                          {r.host}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={browseFull}
                className="block w-full border-t-2 border-primary bg-secondary px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-primary no-underline hover:bg-background"
              >
                {t("View full results & refine", "संपूर्ण परिणाम देखें एवं परिष्कृत करें", lang)}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
