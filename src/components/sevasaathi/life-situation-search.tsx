"use client";

import { useState } from "react";
import { Sparkles, ArrowRight, Globe } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { searchSchemesByText, type ScoredScheme } from "@/lib/match";
import { SchemeCard } from "@/components/sevasaathi/scheme-card";

type Props = {
  schemes: SerializedScheme[];
  onAsk: (s: SerializedScheme, q?: string) => void;
  onSearchLive?: (q: string) => void;
};

const EXAMPLES = [
  { en: "I lost my job", hi: "मेरी नौकरी चली गई" },
  { en: "Money for my daughter's school", hi: "बेटी की पढ़ाई के लिए पैसे" },
  { en: "I am 65 and need a pension", hi: "मैं 65 वर्ष का हूँ, पेंशन चाहिए" },
  { en: "I need health insurance", hi: "मुझे स्वास्थ्य बीमा चाहिए" },
];

/**
 * Plain-language "describe your situation" search. The citizen types in their
 * own words ("I lost my job") and we map it to schemes — no official category
 * names needed. Works fully offline via the keyword matcher.
 */
export function LifeSituationSearch({ schemes, onAsk, onSearchLive }: Props) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [text, setText] = useState("");
  const [results, setResults] = useState<ScoredScheme[] | null>(null);

  const run = (q?: string) => {
    const query = (q ?? text).trim();
    if (q !== undefined) setText(q);
    if (!query) return;
    setResults(searchSchemesByText(schemes, query, 6));
  };

  return (
    <section id="describe" className="mx-auto w-full max-w-5xl scroll-mt-32 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="font-serif text-xl font-bold text-foreground">
            {tt("Tell us in your own words", "अपने शब्दों में बताएँ")}
          </h2>
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          {tt(
            "Describe your situation — we will find the schemes that can help.",
            "अपनी स्थिति बताएँ — हम वे योजनाएँ खोजेंगे जो मदद कर सकती हैं।"
          )}
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                run();
              }
            }}
            rows={2}
            placeholder={tt("e.g. I am a daily-wage worker and need health cover for my family", "जैसे मैं दिहाड़ी मज़दूर हूँ और परिवार के लिए स्वास्थ्य बीमा चाहिए")}
            aria-label={tt("Describe your situation", "अपनी स्थिति बताएँ")}
            className="min-h-[52px] flex-1 rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => run()}
            className="inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            {tt("Find help", "सहायता खोजें")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Example chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-xs text-muted-foreground">{tt("Try:", "आज़माएँ:")}</span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.en}
              type="button"
              onClick={() => run(tt(ex.en, ex.hi))}
              className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground hover:border-primary hover:bg-primary/5"
            >
              {tt(ex.en, ex.hi)}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {results !== null && (
        <div className="mt-4" aria-live="polite">
          {results.length === 0 ? (
            <div className="rounded-lg border border-border bg-background p-4 text-center">
              <p className="text-sm text-muted-foreground">
                {tt(
                  "We could not match that to a local scheme. Would you like to search the live internet for matching official portals?",
                  "हम उसे किसी स्थानीय योजना से मिला नहीं सके। क्या आप मेल खाते आधिकारिक पोर्टल्स के लिए लाइव इंटरनेट पर खोजना चाहेंगे?"
                )}
              </p>
              {onSearchLive && text.trim() && (
                <button
                  type="button"
                  onClick={() => onSearchLive(text)}
                  className="gov-btn mt-3 inline-flex items-center gap-1.5 border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground no-underline hover:bg-primary/90"
                >
                  <Globe className="h-4 w-4" />
                  {tt("Do Live Internet Search", "लाइव इंटरनेट खोजें")}
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-3 text-sm font-semibold text-primary">
                {tt(`We found ${results.length} that may help.`, `हमें ${results.length} मिलीं जो मदद कर सकती हैं।`)}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((r, i) => (
                  <SchemeCard
                    key={r.scheme.id}
                    scheme={r.scheme}
                    reasons={r.reasons}
                    rank={i + 1}
                    onAsk={onAsk}
                  />
                ))}
              </div>
              {onSearchLive && text.trim() && (
                <div className="mt-4 p-4 border border-accent/20 bg-accent/5 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5 text-accent animate-pulse shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {tt("Want to search the live internet instead?", "क्या आप इसके बजाय लाइव इंटरनेट खोजना चाहते हैं?")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tt(`Do a real-time internet search for "${text}" across official government sites.`, `आधिकारिक सरकारी साइटों पर "${text}" के लिए वास्तविक समय में इंटरनेट खोज करें।`)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSearchLive(text)}
                    className="gov-btn inline-flex items-center gap-1.5 bg-accent text-accent-foreground px-4 py-2 text-xs font-bold uppercase tracking-wide hover:bg-accent/90 shrink-0"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {tt("Do Live Internet Search", "लाइव इंटरनेट खोजें")}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
