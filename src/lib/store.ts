"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "en" | "hi";
export type FontSize = "normal" | "large" | "xlarge";

type SevaState = {
  lang: Lang;
  voiceMode: boolean;
  fontSize: FontSize;
  highContrast: boolean;
  sessionId: string;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  setVoiceMode: (v: boolean) => void;
  toggleVoice: () => void;
  setFontSize: (f: FontSize) => void;
  cycleFontSize: () => void;
  setHighContrast: (v: boolean) => void;
  toggleHighContrast: () => void;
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
      fontSize: "normal",
      highContrast: false,
      // Start empty on both server and client to avoid hydration mismatch
      // from Date.now()/Math.random(). Generated on the client in ensureSession().
      sessionId: "",
      setLang: (l) => set({ lang: l }),
      toggleLang: () => set((s) => ({ lang: s.lang === "en" ? "hi" : "en" })),
      setVoiceMode: (v) => set({ voiceMode: v }),
      toggleVoice: () => set((s) => ({ voiceMode: !s.voiceMode })),
      setFontSize: (f) => set({ fontSize: f }),
      cycleFontSize: () =>
        set((s) => {
          const next: FontSize =
            s.fontSize === "normal" ? "large" : s.fontSize === "large" ? "xlarge" : "normal";
          return { fontSize: next };
        }),
      setHighContrast: (v) => set({ highContrast: v }),
      toggleHighContrast: () => set((s) => ({ highContrast: !s.highContrast })),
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
