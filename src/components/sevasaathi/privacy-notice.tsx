"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "sevasaathi-privacy-accepted";

/** DPDP-style lightweight privacy notice. Shows once until accepted. */
export function PrivacyNotice() {
  const { lang } = useSeva();
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const accepted = localStorage.getItem(STORAGE_KEY);
      // Sync external storage (localStorage) → React state on mount. This is a
      // valid external-store read; the setState is intentional.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!accepted) setShow(true);
    } catch {
      // localStorage may be unavailable; default to not showing to avoid blocking.
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // ignore
    }
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur"
      role="dialog"
      aria-label={t("Privacy notice", "गोपनीयता सूचना", lang)}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center">
        <ShieldCheck className="hidden h-5 w-5 shrink-0 text-accent sm:block" aria-hidden />
        <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
          {t(
            "SevaSaathi keeps your progress only on this phone (anonymous). We never ask for your full Aadhaar or bank details. Always confirm scheme details on the official government portal.",
            "SevaSaathi आपकी प्रगति सिर्फ़ इसी फ़ोन पर (गुमनाम रूप से) सहेजता है। हम कभी पूरा आधार या बैंक जानकारी नहीं माँगते। योजना की जानकारी हमेशा आधिकारिक पोर्टल पर पुष्टि करें।",
            lang
          )}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            size="sm"
            onClick={accept}
            className="touch-lg rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {t("Got it", "ठीक है", lang)}
          </Button>
          <button
            type="button"
            onClick={accept}
            className="rounded-full p-1 text-muted-foreground hover:bg-secondary"
            aria-label={t("Dismiss", "बंद करें", lang)}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
