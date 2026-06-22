"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const STORAGE_KEY = "sevasaathi-install-dismissed";

/** "Add to home screen" banner — appears when the browser offers PWA install. */
export function InstallPrompt() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Respect a previous dismissal — a government portal shouldn't re-nag on
    // every visit (the old version only tracked this in component state).
    try {
      if (localStorage.getItem(STORAGE_KEY)) setDismissed(true);
    } catch {
      // localStorage may be unavailable.
    }
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  const remember = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // ignore
    }
  };

  if (!evt || dismissed) return null;

  const install = async () => {
    try {
      await evt.prompt();
      await evt.userChoice;
      remember(); // installed or declined — either way, don't ask again.
    } finally {
      setEvt(null);
    }
  };

  const dismiss = () => {
    remember();
    setDismissed(true);
  };

  return (
    // On mobile sit above the Help Desk FAB (fixed bottom-5 right-5); on desktop
    // the banner is bottom-left and the FAB bottom-right, so no overlap.
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-primary/30 bg-card p-3 shadow-lg sm:bottom-3 sm:left-3 sm:right-auto">
      <Download className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <p className="flex-1 text-sm text-foreground">
        {tt("Install SevaSaathi for quick, offline access.", "तेज़, ऑफ़लाइन उपयोग हेतु सेवासाथी इंस्टॉल करें।")}
      </p>
      <button type="button" onClick={install} className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90">
        {tt("Install", "इंस्टॉल")}
      </button>
      <button type="button" onClick={dismiss} aria-label={tt("Dismiss", "बंद करें")} className="shrink-0 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
