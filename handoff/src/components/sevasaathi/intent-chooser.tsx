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
  onPick: (f: IntentFilter) => void;
  onStartWizard: () => void;
};

const TILES: {
  id: string;
  en: string;
  hi: string;
  mark: string;
  icon: React.ReactNode;
  filter: IntentFilter;
}[] = [
  { id: "study",   en: "Study & Scholarships", hi: "पढ़ाई व छात्रवृत्ति", mark: "EDU", icon: <GraduationCap className="h-6 w-6" />, filter: { category: "scholarship", q: "" } },
  { id: "work",    en: "Job & Skilling",        hi: "नौकरी व कौशल",        mark: "JOB", icon: <Briefcase       className="h-6 w-6" />, filter: { category: "job", q: "" } },
  { id: "health",  en: "Health & Insurance",    hi: "स्वास्थ्य व बीमा",    mark: "MED", icon: <HeartPulse      className="h-6 w-6" />, filter: { category: "welfare", q: "ayushman health" } },
  { id: "housing", en: "Housing",               hi: "आवास",               mark: "HSG", icon: <Home            className="h-6 w-6" />, filter: { category: "welfare", q: "awas housing" } },
  { id: "pension", en: "Pension & Seniors",     hi: "पेंशन व वरिष्ठ",     mark: "PEN", icon: <HandCoins       className="h-6 w-6" />, filter: { category: "welfare", q: "pension old age" } },
  { id: "women",   en: "Women & Girls",         hi: "महिला व बालिका",      mark: "W&G", icon: <HandHeart       className="h-6 w-6" />, filter: { category: "all",     q: "women girl beti" } },
];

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
            className="gov-section group flex min-h-[100px] items-center gap-3 p-4 text-left transition-colors hover:border-primary hover:bg-primary/5"
          >
            {/* Letter-mark badge */}
            <span className="gov-mark shrink-0">{tile.mark}</span>
            <span className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground group-hover:text-primary">
                {tt(tile.en, tile.hi)}
              </span>
              <span className="hidden text-muted-foreground sm:block" aria-hidden>
                {tile.icon}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Primary CTA — solid navy, no rounding */}
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onStartWizard}
          className="gov-btn inline-flex min-h-[52px] items-center gap-2 bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/90"
        >
          <ListChecks className="h-5 w-5" aria-hidden />
          {tt("Find my schemes — answer 5 questions", "मेरी योजनाएँ खोजें — 5 प्रश्न")}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </section>
  );
}
