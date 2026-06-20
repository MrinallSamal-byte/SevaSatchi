"use client";

import { MessageCircle, Printer, Share2, Smartphone } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";

/** WhatsApp / SMS / Print / Native share buttons for a scheme. */
export function ShareButtons({ scheme }: { scheme: SerializedScheme }) {
  const { lang } = useSeva();
  const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
  // Use a relative URL for SSR/CSR consistency; resolve to absolute on click
  // via a ref to avoid hydration mismatches from window.location.
  const shareText = `${title} — ${t(
    "Eligibility, documents & how to apply on SevaSaathi Portal",
    "पात्रता, दस्तावेज़ व आवेदन प्रक्रिया — सेवासाथी पोर्टल पर",
    lang
  )}\n/schemes/${scheme.slug}`;
  const encoded = encodeURIComponent(shareText);

  const waLink = `https://wa.me/?text=${encoded}`;
  const smsLink = `sms:?&body=${encoded}`;

  const nativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        const absUrl = `${window.location.origin}/schemes/${scheme.slug}`;
        await navigator.share({ title, text: shareText, url: absUrl });
      } catch {
        // user cancelled
      }
    } else {
      // fallback: open WhatsApp
      window.open(waLink, "_blank", "noopener,noreferrer");
    }
  };

  const btn =
    "gov-btn inline-flex h-9 items-center gap-1.5 border border-border bg-card px-3 text-xs font-semibold text-foreground no-underline hover:bg-secondary";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {t("Share", "साझा करें", lang)}:
      </span>
      <a href={waLink} target="_blank" rel="noopener noreferrer" className={btn}>
        <MessageCircle className="h-3.5 w-3.5 text-accent" aria-hidden />
        {t("WhatsApp", "व्हाट्सऐप", lang)}
      </a>
      <a href={smsLink} className={btn}>
        <Smartphone className="h-3.5 w-3.5" aria-hidden />
        {t("SMS", "एसएमएस", lang)}
      </a>
      <button type="button" onClick={() => window.print()} className={btn}>
        <Printer className="h-3.5 w-3.5" aria-hidden />
        {t("Print", "प्रिंट", lang)}
      </button>
      <button type="button" onClick={nativeShare} className={btn}>
        <Share2 className="h-3.5 w-3.5" aria-hidden />
        {t("More", "अधिक", lang)}
      </button>
    </div>
  );
}
