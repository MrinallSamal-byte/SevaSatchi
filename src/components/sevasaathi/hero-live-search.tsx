"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  ExternalLink,
  X,
  Mic,
  MicOff,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { fetchSearchLive, type SearchResult } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const MIN_CHARS = 3;
const DEBOUNCE_MS = 650;

/**
 * Citizen search — real-time web search of official sources as the citizen types.
 * Rendered as a plain, bordered search form on the welcome band (no gradients).
 */
export function HeroLiveSearch() {
  const { lang } = useSeva();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const activeRef = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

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
        setSearchError(false);
      } catch (e) {
        if (cancelled || ac.signal.aborted) return;
        console.error("[hero-live-search]", e);
        setResults([]);
        setSearchError(true);
      } finally {
        if (!cancelled && activeRef.current === debouncedQ) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQ]);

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

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({
        title: t("Voice search unavailable", "आवाज़ खोज उपलब्ध नहीं", lang),
        description: t(
          "This browser doesn't support voice search. Please type your search instead.",
          "यह ब्राउज़र आवाज़ खोज का समर्थन नहीं करता। कृपया टाइप करके खोजें।",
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
      const transcript = event.results[0][0].transcript;
      setQ(transcript);
      setListening(false);
    };
    // Tell the user *why* the mic stopped — voice is the primary input for users
    // who can't type, so a silent failure pushes them back to the keyboard.
    recognition.onerror = (event: any) => {
      setListening(false);
      const err = event?.error;
      if (err === "aborted") return; // user stopped it — no message needed
      let description: string;
      if (err === "not-allowed" || err === "service-not-allowed") {
        description = t(
          "Microphone access is blocked. Please allow the microphone in your browser settings, then tap the mic again.",
          "माइक्रोफ़ोन की अनुमति बंद है। कृपया ब्राउज़र सेटिंग में माइक्रोफ़ोन चालू करें, फिर माइक दोबारा दबाएँ।",
          lang
        );
      } else if (err === "no-speech") {
        description = t(
          "I didn't hear anything. Please tap the mic and speak clearly.",
          "मुझे कुछ सुनाई नहीं दिया। कृपया माइक दबाकर साफ़ बोलें।",
          lang
        );
      } else if (err === "audio-capture") {
        description = t(
          "No microphone was found on this device.",
          "इस डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला।",
          lang
        );
      } else if (err === "network") {
        description = t(
          "Voice search needs an internet connection. Please check your network and try again.",
          "आवाज़ खोज के लिए इंटरनेट ज़रूरी है। कृपया नेटवर्क जाँचकर पुनः प्रयास करें।",
          lang
        );
      } else {
        description = t(
          "Voice search didn't work. Please type your search instead.",
          "आवाज़ खोज काम नहीं आई। कृपया टाइप करके खोजें।",
          lang
        );
      }
      toast({ title: t("Voice search", "आवाज़ खोज", lang), description, variant: "destructive" });
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  return (
    <div ref={wrapRef} className="relative mt-5 w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          browseFull();
        }}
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
            onFocus={() => {
              if (q.trim().length >= MIN_CHARS) setOpen(true);
            }}
            placeholder={t(
              "Search schemes, scholarships, jobs — or describe your need",
              "योजना, छात्रवृत्ति, नौकरी खोजें — या अपनी आवश्यकता बताएँ",
              lang
            )}
            className="h-12 border border-border bg-background pl-9 pr-9 text-base text-foreground"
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
        <button
          type="button"
          onClick={listening ? stopVoice : startVoice}
          className={cn(
            "h-12 border px-3 text-sm font-medium transition-colors",
            listening
              ? "border-destructive bg-destructive/10 text-destructive animate-pulse"
              : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
          )}
          aria-label={listening ? t("Stop recording", "रिकॉर्डिंग रोकें", lang) : t("Voice search", "आवाज़ से खोजें", lang)}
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

      {/* Live results dropdown */}
      {open && debouncedQ.length >= MIN_CHARS && (
        <div
          className="gov-section absolute z-30 mt-1 max-h-[60vh] w-full overflow-y-auto scroll-slim"
          role="listbox"
          aria-label={t("Live search results", "लाइव खोज परिणाम", lang)}
        >
          <div className="flex items-center justify-between border-b border-border bg-secondary px-3 py-2 text-xs font-bold uppercase tracking-wide text-foreground">
            <span className="inline-flex items-center gap-1.5" aria-live="polite" aria-atomic="true">
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  {t("Searching official sources…", "आधिकारिक स्रोतों में खोज जारी…", lang)}
                </>
              ) : (
                <>
                  {t(`${results.length} results for`, `${results.length} परिणाम`, lang)}{" "}
                  <span className="lowercase">&ldquo;{debouncedQ}&rdquo;</span>
                </>
              )}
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

          {results.length === 0 && !loading ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              {searchError
                ? t(
                    "Couldn't reach search. Please check your internet connection and try again.",
                    "खोज तक नहीं पहुँच सके। कृपया अपना इंटरनेट कनेक्शन जाँचें और पुनः प्रयास करें।",
                    lang
                  )
                : t(
                    "No results found. Please refine your search terms.",
                    "कोई परिणाम नहीं। कृपया खोज शब्द परिष्कृत करें।",
                    lang
                  )}
            </p>
          ) : (
            <ul className="py-0">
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
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{r.host}</span>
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
        </div>
      )}
    </div>
  );
}
