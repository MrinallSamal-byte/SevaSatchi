"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "en" | "hi";

type SevaState = {
  lang: Lang;
  voiceMode: boolean;
  sessionId: string;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  setVoiceMode: (v: boolean) => void;
  toggleVoice: () => void;
  ensureSession: () => string;
};

function genSession(): string {
  // Lightweight anonymous session id (stored locally). No PII.
  return (
    "ss_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 10)
  );
}

export const useSeva = create<SevaState>()(
  persist(
    (set, get) => ({
      lang: "en",
      voiceMode: false,
      sessionId: genSession(),
      setLang: (l) => set({ lang: l }),
      toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "hi" : "en" })),
      setVoiceMode: (v) => set({ voiceMode: v }),
      toggleVoice: () => set((s) => ({ voiceMode: !s.voiceMode })),
      ensureSession: () => {
        const s = get().sessionId;
        return s || genSession();
      },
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
