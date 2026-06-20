"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { useSeva, t } from "@/lib/store";

const STORAGE_KEY = "sevasaathi-privacy-accepted";

/** Privacy notice (DPDP-style). Shown once until accepted. */
export function PrivacyNotice() {
  const { lang } = useSeva();
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      const accepted = localStorage.getItem(STORAGE_KEY);
      // Sync external storage (localStorage) → React state on mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!accepted) setShow(true);
    } catch {
      // localStorage may be unavailable.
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
      className="fixed inset-x-0 bottom-0 z-[60] border-t-2 border-primary bg-card px-4 py-3 shadow-lg"
      role="dialog"
      aria-label={t("Privacy Notice", "गोपनीयता सूचना", lang)}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-start">
        <ShieldCheck className="hidden h-5 w-5 shrink-0 text-primary sm:mt-0.5 sm:block" aria-hidden />
        <p className="flex-1 text-xs leading-relaxed text-foreground">
          <span className="font-bold">{t("Privacy Notice:", "गोपनीयता सूचना:", lang)}</span>{" "}
          {t(
            "This portal stores your application progress only on this device, using an anonymous identifier. SevaSaathi never requests your full Aadhaar number, bank account details, or any one-time password. Citizens are advised to verify all scheme details on the respective official Government of India portal.",
            "यह पोर्टल आपकी आवेदन प्रगति केवल इसी डिवाइस पर, एक गुमनाम पहचानकर्ता के साथ सहेजता है। सेवासाथी कभी भी आपका पूरा आधार नंबर, बैंक खाता विवरण, या कोई वन-टाइम पासवर्द नहीं माँगता। नागरिकों से अनुरोध है कि सभी योजना विवरण संबंधित आधिकारिक भारत सरकार पोर्टल पर सत्यापित करें।",
            lang
          )}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={accept}
            className="gov-btn h-9 border border-primary bg-primary px-4 text-xs font-bold uppercase tracking-wide text-primary-foreground no-underline hover:bg-primary/90"
          >
            {t("Accept", "स्वीकार करें", lang)}
          </button>
          <button
            type="button"
            onClick={accept}
            className="p-1 text-muted-foreground hover:bg-secondary"
            aria-label={t("Dismiss", "बंद करें", lang)}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
