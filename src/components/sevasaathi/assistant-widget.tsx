"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Loader2, Globe, Mic, MicOff } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { askAssistant } from "@/lib/api";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contextScheme: SerializedScheme | null;
  initialQuery?: string;
  onClearInitialQuery?: () => void;
};

const SUGGESTIONS_EN = [
  "Which scholarship can a Class 10 SC student apply for?",
  "How do I make an e-SHRAM card?",
  "What documents do I need for PM Vishwakarma?",
  "Am I eligible for Ayushman Bharat if I am 72?",
];
const SUGGESTIONS_HI = [
  "कक्षा 10 के SC छात्र के लिए कौन-सी छात्रवृत्ति है?",
  "ई-श्रम कार्ड कैसे बनाएँ?",
  "पीएम विश्वकर्मा के लिए कौन-कौन से दस्तावेज़ चाहिए?",
  "क्या 72 वर्ष की उम्र में आयुष्मान भारत मिलेगा?",
];

export function AssistantWidget({ open, onOpenChange, contextScheme, initialQuery, onClearInitialQuery }: Props) {
  const { lang } = useSeva();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [liveSearch, setLiveSearch] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const greeting =
    lang === "hi"
      ? "नमस्कार। यह सेवासाथी सहायता डेस्क है। आप सरकारी योजनाओं, छात्रवृत्तियों एवं रोज़गार कार्यक्रमों से संबंधित कोई भी प्रश्न पूछ सकते हैं। उत्तर सरल भाषा में दिया जाएगा।"
      : "Greetings. This is the SevaSaathi Help Desk. You may ask any question regarding government schemes, scholarships, or employment programmes. Responses will be provided in plain language.";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;
    const next: Msg[] = [...messages, { role: "user", content: clean }];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      const reply = await askAssistant({
        messages: next,
        lang: lang === "hi" ? "hi" : "en",
        schemeId: contextScheme?.id,
        liveSearch,
      });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            lang === "hi"
              ? "क्षमा करें, उत्तर देने में तकनीकी समस्या उत्पन्न हुई है। कृपया कुछ समय पश्चात पुनः प्रयास करें अथवा निकटतम सीएससी केंद्र से संपर्क करें।"
              : "We apologise — a technical issue has occurred. Please try again shortly, or contact your nearest Common Service Centre (CSC).",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  // The initialQuery effect must call the LATEST send() — capturing it directly
  // would send with a stale message list. Keep a ref pointed at the current one
  // (updated in an effect, never during render).
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  useEffect(() => {
    if (open && initialQuery && initialQuery.trim()) {
      const q = initialQuery.trim();
      onClearInitialQuery?.();
      sendRef.current(q);
    }
  }, [open, initialQuery, onClearInitialQuery]);

  const startVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(lang === "hi" ? "इस ब्राउज़र में आवाज़ खोज उपलब्ध नहीं है।" : "Voice search is not available in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const suggestions = lang === "hi" ? SUGGESTIONS_HI : SUGGESTIONS_EN;

  return (
    <>
      {/* Help Desk toggle — formal square navy button */}
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className="gov-btn fixed bottom-5 right-5 z-50 flex items-center gap-2 border border-primary bg-primary px-4 py-3 text-sm font-bold uppercase tracking-wide text-primary-foreground no-underline hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        aria-label={t("Open Help Desk", "सहायता डेस्क खोलें", lang)}
        aria-expanded={open}
      >
        {open ? <X className="h-4 w-4" aria-hidden /> : <MessageCircle className="h-4 w-4" aria-hidden />}
        <span className="hidden sm:inline">{t("Help Desk", "सहायता डेस्क", lang)}</span>
      </button>

      {/* Help Desk panel */}
      {open && (
        <div
          className="gov-section fixed bottom-20 right-3 z-50 flex h-[70vh] max-h-[560px] w-[94vw] max-w-sm flex-col overflow-hidden rounded-none shadow-2xl animate-gov-fade sm:right-5"
          role="dialog"
          aria-modal="true"
          aria-label={t("Help Desk", "सहायता डेस्क", lang)}
          onKeyDown={(e) => { if (e.key === "Escape") onOpenChange(false); }}
        >
          {/* Header */}
          <div className="gov-masthead flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-serif text-sm font-bold leading-tight">
                {t("Help Desk — SevaSaathi", "सहायता डेस्क — सेवासाथी", lang)}
              </p>
              <p className="truncate text-[11px] text-primary-foreground/80">
                {contextScheme
                  ? (lang === "hi" && contextScheme.titleHi ? contextScheme.titleHi : contextScheme.title)
                  : t("Assistance on schemes and applications", "योजनाओं एवं आवेदनों पर सहायता", lang)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="p-1 text-primary-foreground/90 hover:bg-primary-foreground/15"
              aria-label={t("Close", "बंद करें", lang)}
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="scroll-slim flex-1 space-y-2 overflow-y-auto border-x border-border bg-secondary/30 p-3"
            aria-live="polite"
            aria-label={t("Conversation", "वार्तालाप", lang)}
          >
            {/* Greeting */}
            <div className="flex gap-2">
              <span className="gov-mark mt-0.5 shrink-0">HD</span>
              <div className="max-w-[80%] whitespace-pre-wrap border border-border bg-card px-3 py-2 text-sm text-foreground">
                {greeting}
              </div>
            </div>

            {messages.map((m, i) => (
              <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
                <span
                  className={cn(
                    "gov-mark mt-0.5 shrink-0",
                    m.role === "user" ? "border-accent text-accent" : ""
                  )}
                  aria-hidden
                >
                  {m.role === "user" ? (lang === "hi" ? "आप" : "YOU") : "HD"}
                </span>
                <div
                  className={cn(
                    "max-w-[82%] whitespace-pre-wrap px-3 py-2 text-sm",
                    m.role === "user"
                      ? "border border-accent bg-accent/10 text-foreground"
                      : "border border-border bg-card text-foreground"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex gap-2">
                <span className="gov-mark mt-0.5 shrink-0" aria-hidden>HD</span>
                <div className="border border-border bg-card px-3 py-2 text-sm text-muted-foreground flex items-center gap-1.5">
                  <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" aria-hidden />{" "}
                  <span>
                    {liveSearch
                      ? t("Searching internet live…", "लाइव इंटरनेट खोज जारी…", lang)
                      : t("Please wait…", "कृपया प्रतीक्षा करें…", lang)}
                  </span>
                </div>
              </div>
            )}

            {/* Suggested queries (only before first user message) */}
            {messages.length === 0 && (
              <div className="space-y-1 pt-1">
                <p className="px-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {t("Suggested queries", "सुझाए गए प्रश्न", lang)}
                </p>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(s)}
                    className="flex w-full items-start gap-2 border border-border bg-card px-3 py-2 text-left text-xs text-foreground no-underline hover:bg-secondary"
                  >
                    <span className="mt-1 inline-block h-1 w-1 shrink-0 bg-primary" aria-hidden />
                    <span className="line-clamp-2">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Toolbar for Live Search option */}
          <div className="flex items-center justify-between border-t border-x border-border bg-secondary/20 px-3 py-1.5 text-xs">
            <button
              type="button"
              onClick={() => setLiveSearch(!liveSearch)}
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-1 border transition-colors",
                liveSearch
                  ? "border-accent bg-accent/15 text-accent font-bold"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{t("Live Web Search", "लाइव वेब खोज", lang)}</span>
            </button>
            <span className="text-[10px] text-muted-foreground">
              {liveSearch
                ? t("Answers from internet", "इंटरनेट से जवाब", lang)
                : t("Answers from directory", "निर्देशिका से जवाब", lang)}
            </span>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border border-border bg-card p-2.5"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("Type your query…", "अपना प्रश्न लिखें…", lang)}
              className="min-w-0 flex-1 border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
              aria-label={t("Your query", "आपका प्रश्न", lang)}
            />
            <button
              type="button"
              onClick={listening ? stopVoice : startVoice}
              disabled={sending}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center border transition-colors",
                listening
                  ? "border-destructive bg-destructive/10 text-destructive animate-pulse"
                  : "border-border bg-card text-muted-foreground hover:bg-secondary"
              )}
              aria-label={listening ? t("Stop recording", "रिकॉर्डिंग रोकें", lang) : t("Speak", "बोलें", lang)}
            >
              {listening ? <MicOff className="h-4 w-4" aria-hidden /> : <Mic className="h-4 w-4" aria-hidden />}
            </button>
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="gov-btn flex h-10 w-10 shrink-0 items-center justify-center border border-primary bg-primary text-primary-foreground disabled:opacity-40"
              aria-label={t("Send", "भेजें", lang)}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
