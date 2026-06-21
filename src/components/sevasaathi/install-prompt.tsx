"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Add to home screen" banner — appears when the browser offers PWA install. */
export function InstallPrompt() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  if (!evt || dismissed) return null;

  const install = async () => {
    try {
      await evt.prompt();
      await evt.userChoice;
    } finally {
      setEvt(null);
    }
  };

  return (
    <div className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-primary/30 bg-card p-3 shadow-lg sm:left-3 sm:right-auto">
      <Download className="h-5 w-5 shrink-0 text-primary" aria-hidden />
      <p className="flex-1 text-sm text-foreground">
        {tt("Install SevaSaathi for quick, offline access.", "तेज़, ऑफ़लाइन उपयोग हेतु सेवासाथी इंस्टॉल करें।")}
      </p>
      <button type="button" onClick={install} className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90">
        {tt("Install", "इंस्टॉल")}
      </button>
      <button type="button" onClick={() => setDismissed(true)} aria-label={tt("Dismiss", "बंद करें")} className="shrink-0 text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
