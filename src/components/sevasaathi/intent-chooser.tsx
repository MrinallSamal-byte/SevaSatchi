"use client";

import {
  GraduationCap,
  Briefcase,
  HeartPulse,
  Home,
  HandCoins,
  HandHeart,
  ListChecks,
  ArrowRight,
} from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";

export type IntentFilter = { category: string; q: string };

type Props = {
  /** Apply a browse filter and scroll to the results. */
  onPick: (f: IntentFilter) => void;
  /** Start the 5-question guided assessment. */
  onStartWizard: () => void;
};

const TILES: {
  id: string;
  en: string;
  hi: string;
  icon: React.ReactNode;
  filter: IntentFilter;
}[] = [
  { id: "study", en: "Study & Scholarships", hi: "पढ़ाई व छात्रवृत्ति", icon: <GraduationCap className="h-7 w-7" />, filter: { category: "scholarship", q: "" } },
  { id: "work", en: "Job & Skilling", hi: "नौकरी व कौशल", icon: <Briefcase className="h-7 w-7" />, filter: { category: "job", q: "" } },
  { id: "health", en: "Health & Insurance", hi: "स्वास्थ्य व बीमा", icon: <HeartPulse className="h-7 w-7" />, filter: { category: "welfare", q: "ayushman health" } },
  { id: "housing", en: "Housing", hi: "आवास", icon: <Home className="h-7 w-7" />, filter: { category: "welfare", q: "awas housing" } },
  { id: "pension", en: "Pension & Seniors", hi: "पेंशन व वरिष्ठ", icon: <HandCoins className="h-7 w-7" />, filter: { category: "welfare", q: "pension old age" } },
  { id: "women", en: "Women & Girls", hi: "महिला व बालिका", icon: <HandHeart className="h-7 w-7" />, filter: { category: "all", q: "women girl beti pragati" } },
];

/**
 * The friendly front door: one plain question and large icon choices, so a
 * low-literacy user can self-route in one tap. A prominent "answer 5 questions"
 * CTA leads to the guided eligibility assessment.
 */
export function IntentChooser({ onPick, onStartWizard }: Props) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <section id="help-with" className="mx-auto w-full max-w-5xl scroll-mt-32 px-4 py-8">
      <h2 className="text-center font-serif text-2xl font-bold text-foreground sm:text-3xl">
        {tt("What do you need help with?", "आपको किसमें सहायता चाहिए?")}
      </h2>
      <p className="mx-auto mt-1 max-w-xl text-center text-sm text-muted-foreground">
        {tt(
          "Tap a topic below, or answer 5 quick questions and we will shortlist schemes for you.",
          "नीचे कोई विषय चुनें, या 5 छोटे प्रश्नों के उत्तर दें और हम आपके लिए योजनाएँ चुनेंगे।"
        )}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TILES.map((tile) => (
          <button
            key={tile.id}
            type="button"
            onClick={() => onPick(tile.filter)}
            className="flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-4 text-center transition-colors hover:border-primary hover:bg-primary/5"
          >
            <span className="text-primary" aria-hidden>
              {tile.icon}
            </span>
            <span className="text-sm font-semibold text-foreground">{tt(tile.en, tile.hi)}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onStartWizard}
          className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/90"
        >
          <ListChecks className="h-5 w-5" aria-hidden />
          {tt("Find my schemes — answer 5 questions", "मेरी योजनाएँ खोजें — 5 प्रश्न")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </section>
  );
}
