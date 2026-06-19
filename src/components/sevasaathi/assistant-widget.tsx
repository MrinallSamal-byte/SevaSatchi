"use client";

import { useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  Loader2,
  Mic,
  Square,
} from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { askAssistant, transcribeAudio } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contextScheme: SerializedScheme | null;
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

export function AssistantWidget({
  open,
  onOpenChange,
  contextScheme,
}: Props) {
  const { lang } = useSeva();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micSupported, setMicSupported] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const greeting =
    lang === "hi"
      ? "नमस्ते! मैं साथी हूँ 🙏 आप सरकारी योजना, छात्रवृत्ति या नौकरी के बारे में कुछ भी पूछ सकते हैं। मैं आसान शब्दों में जवाब दूँगा।"
      : "Hello! I'm Saathi 🙏 Ask me anything about government schemes, scholarships or jobs. I'll reply in simple words.";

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
        lang: lang as Lang,
        scheme: contextScheme ?? undefined,
      });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            lang === "hi"
              ? "माफ़ कीजिए, अभी जवाब नहीं दे पा रहा। थोड़ी देर बाद कोशिश करें या नज़दीकी CSC जाएँ।"
              : "Sorry, I can't reply right now. Please try again shortly or visit your nearest CSC.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const suggestions = lang === "hi" ? SUGGESTIONS_HI : SUGGESTIONS_EN;

  // Detect microphone support once.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicSupported(false);
    }
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size === 0) {
          setTranscribing(false);
          return;
        }
        // Convert to base64 and transcribe.
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = reader.result as string;
          setTranscribing(true);
          try {
            const text = await transcribeAudio(dataUrl);
            if (text) {
              setInput(text);
              inputRef.current?.focus();
            } else {
              toast({
                title: t("Couldn't hear that", "सुनाई नहीं दिया", lang),
                description: t("Please try speaking again.", "कृपया फिर से बोलकर बताएँ।", lang),
              });
            }
          } catch (e) {
            toast({
              title: t("Voice input failed", "आवाज़ इनपुट विफल", lang),
              description: e instanceof Error ? e.message : t("Please type instead.", "कृपया टाइप करें।", lang),
              variant: "destructive",
            });
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      toast({
        title: t("Microphone blocked", "माइक ब्लॉक है", lang),
        description: t("Allow microphone access in your browser to use voice.", "आवाज़ के लिए ब्राउज़र में माइक की अनुमति दें।", lang),
        variant: "destructive",
      });
      setMicSupported(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <>
      {/* Floating toggle button */}
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-saffron-gradient text-white shadow-lg shadow-primary/30 transition-transform hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        aria-label={t("Open Saathi assistant", "साथी सहायक खोलें", lang)}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" aria-hidden /> : <MessageCircle className="h-6 w-6" aria-hidden />}
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-accent" />
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className="fixed bottom-24 right-3 z-50 flex h-[70vh] max-h-[560px] w-[94vw] max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-seva-rise sm:right-5"
          role="dialog"
          aria-label={t("Saathi assistant", "साथी सहायक", lang)}
        >
          {/* Header */}
          <div className="flex items-center gap-3 bg-saffron-gradient px-4 py-3 text-white">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/20 text-lg" aria-hidden>
              🙏
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight">
                {t("Saathi — your helper", "साथी — आपका सहायक", lang)}
              </p>
              <p className="truncate text-[11px] text-white/80">
                {contextScheme
                  ? (lang === "hi" && contextScheme.titleHi ? contextScheme.titleHi : contextScheme.title)
                  : t("Ask about any scheme", "किसी भी योजना के बारे में पूछें", lang)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-full p-1 text-white/90 hover:bg-white/20"
              aria-label={t("Close", "बंद करें", lang)}
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {/* Messages — announced to screen readers as they arrive */}
          <div
            ref={scrollRef}
            className="scroll-slim flex-1 space-y-3 overflow-y-auto bg-secondary/30 p-3"
            aria-live="polite"
            aria-label={t("Conversation", "बातचीत", lang)}
          >
            {/* Greeting bubble */}
            <div className="flex gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-sm" aria-hidden>
                🙏
              </span>
              <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-border bg-card px-3 py-2 text-sm text-foreground shadow-sm">
                {greeting}
              </div>
            </div>

            {messages.map((m, i) => (
              <div
                key={i}
                className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}
              >
                <span
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm",
                    m.role === "user" ? "bg-accent/20" : "bg-primary/15"
                  )}
                  aria-hidden
                >
                  {m.role === "user" ? "🧑" : "🤖"}
                </span>
                <div
                  className={cn(
                    "max-w-[82%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-sm",
                    m.role === "user"
                      ? "rounded-tr-sm bg-accent text-accent-foreground"
                      : "rounded-tl-sm border border-border bg-card text-foreground"
                  )}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-sm" aria-hidden>
                  🤖
                </span>
                <div className="rounded-2xl rounded-tl-sm border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />{" "}
                  {t("Saathi is typing…", "साथी लिख रहा है…", lang)}
                </div>
              </div>
            )}

            {/* Suggestions (only before first user message) */}
            {messages.length === 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("Try asking", "पूछकर देखें", lang)}
                </p>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(s)}
                    className="flex w-full items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-left text-xs text-foreground hover:border-primary/40 hover:bg-secondary/50"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                    <span className="line-clamp-2">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-border bg-card p-2.5"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                transcribing
                  ? t("Listening…", "सुन रहा हूँ…", lang)
                  : recording
                  ? t("Recording… tap stop when done", "रिकॉर्ड हो रहा… खत्म पर स्टॉप दबाएँ", lang)
                  : t("Type or speak your question…", "सवाल लिखें या बोलें…", lang)
              }
              className="min-w-0 flex-1 rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-label={t("Your question", "आपका सवाल", lang)}
            />
            {micSupported && (
              <Button
                type="button"
                size="icon"
                onClick={recording ? stopRecording : startRecording}
                disabled={sending || transcribing}
                className={cn(
                  "touch-lg h-11 w-11 shrink-0 rounded-full",
                  recording
                    ? "animate-pulse bg-destructive text-white hover:bg-destructive/90"
                    : "border border-border bg-card text-foreground hover:bg-secondary"
                )}
                aria-label={recording ? t("Stop recording", "रिकॉर्डिंग रोकें", lang) : t("Speak your question", "अपना सवाल बोलें", lang)}
                aria-pressed={recording}
              >
                {transcribing ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : recording ? (
                  <Square className="h-4 w-4 fill-current" aria-hidden />
                ) : (
                  <Mic className="h-5 w-5" aria-hidden />
                )}
              </Button>
            )}
            <Button
              type="submit"
              size="icon"
              disabled={sending || !input.trim()}
              className="touch-lg h-11 w-11 shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
              aria-label={t("Send", "भेजें", lang)}
            >
              {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
