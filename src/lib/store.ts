"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "en" | "hi" | "ta" | "te" | "bn" | "mr";
export type FontSize = "normal" | "large" | "xlarge";

/** A household member captured in Family Mode (mirrors MatchProfile + id/name). */
export type StoredFamilyMember = {
  id: string;
  name: string;
  role: string;
  age: string;
  education: string;
  category: string;
  incomeLakh: number;
  state?: string;
};

type SevaState = {
  lang: Lang;
  fontSize: FontSize;
  highContrast: boolean;
  sessionId: string;
  /** Bookmarked scheme slugs. */
  saved: string[];
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  setFontSize: (f: FontSize) => void;
  cycleFontSize: () => void;
  setHighContrast: (v: boolean) => void;
  toggleHighContrast: () => void;
  toggleSaved: (slug: string) => void;
  isSaved: (slug: string) => boolean;
  familyMembers: StoredFamilyMember[];
  setFamilyMembers: (members: StoredFamilyMember[]) => void;
  wizardStep: number;
  wizardProfile: { role: string; age: string; education: string; educationOther?: string; category: string; incomeLakh: number };
  wizardShowResults: boolean;
  setWizardStep: (step: number) => void;
  setWizardProfile: (profile: { role: string; age: string; education: string; educationOther?: string; category: string; incomeLakh: number }) => void;
  setWizardShowResults: (v: boolean) => void;
  resetWizard: () => void;
};

export const useSeva = create<SevaState>()(
  persist(
    (set, get) => ({
      lang: "en",
      fontSize: "normal",
      highContrast: false,
      // Hydrated from the server session cookie via /api/session (see page.tsx).
      sessionId: "",
      saved: [],
      familyMembers: [],
      wizardStep: 0,
      wizardProfile: { role: "", age: "", education: "", category: "", incomeLakh: 2.5 },
      wizardShowResults: false,
      setLang: (l) => set({ lang: l }),
      toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "hi" : "en" })),
      toggleSaved: (slug) =>
        set((s) => ({
          saved: s.saved.includes(slug)
            ? s.saved.filter((x) => x !== slug)
            : [...s.saved, slug],
        })),
      isSaved: (slug) => get().saved.includes(slug),
      setFontSize: (f) => set({ fontSize: f }),
      cycleFontSize: () =>
        set((s) => {
          const next: FontSize =
            s.fontSize === "normal" ? "large" : s.fontSize === "large" ? "xlarge" : "normal";
          return { fontSize: next };
        }),
      setHighContrast: (v) => set({ highContrast: v }),
      toggleHighContrast: () => set((s) => ({ highContrast: !s.highContrast })),
      setFamilyMembers: (members) => set({ familyMembers: members }),
      setWizardStep: (step) => set({ wizardStep: step }),
      setWizardProfile: (profile) => set({ wizardProfile: profile }),
      setWizardShowResults: (v) => set({ wizardShowResults: v }),
      resetWizard: () => set({ wizardStep: 0, wizardProfile: { role: "", age: "", education: "", category: "", incomeLakh: 2.5 }, wizardShowResults: false }),
    }),
    {
      name: "sevasaathi-prefs",
      // Avoid SSR/CSR hydration mismatch: rehydrate manually in an effect.
      skipHydration: true,
    }
  )
);

/** Pick the right-language string from a bilingual pair. */
export function t(en: string, hi: string, lang: Lang): string {
  return lang === "hi" ? hi : en;
}

export type Translations = Partial<Record<Lang, string>>;

/** Multi-language string lookup with EN fallback. */
export function tl(strings: Translations, lang: Lang): string {
  return strings[lang] ?? strings["en"] ?? "";
}
