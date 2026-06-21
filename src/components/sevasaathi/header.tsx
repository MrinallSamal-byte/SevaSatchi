"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useSeva, t, type FontSize, type Lang } from "@/lib/store";
import { AshokaChakra } from "@/components/ashoka-chakra";
import { cn } from "@/lib/utils";

const NAV = [
  { id: "top", en: "Home", hi: "मुख्य" },
  { id: "eligibility", en: "Find a Scheme", hi: "योजना खोजें" },
  { id: "scheme-list", en: "All Schemes", hi: "सभी योजनाएँ" },
  { id: "my-applications", en: "My Applications", hi: "मेरे आवेदन" },
  { id: "live-search", en: "Web Search", hi: "वेब खोज" },
  { id: "footer", en: "Help Desk", hi: "सहायता" },
];

export function Header() {
  const {
    lang,
    fontSize,
    cycleFontSize,
    highContrast,
    toggleHighContrast,
  } = useSeva();
  const [navOpen, setNavOpen] = useState(false);

  const fontLabel: Record<FontSize, string> = {
    normal: "A",
    large: "A",
    xlarge: "A",
  };
  const fontTitle: Record<FontSize, string> = {
    normal: lang === "hi" ? "मानक आकार" : "Standard text size",
    large: lang === "hi" ? "बड़ा आकार" : "Large text size",
    xlarge: lang === "hi" ? "सबसे बड़ा आकार" : "Extra-large text size",
  };

  const go = (id: string) => {
    setNavOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header id="top" className="relative z-40">
      {/* National tricolor strip */}
      <div className="tricolor-strip" aria-hidden>
        <span className="tricolor-saffron" />
        <span className="tricolor-white" />
        <span className="tricolor-green" />
      </div>

      {/* Utility bar */}
      <div className="gov-band border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <span className="font-medium text-muted-foreground">
            {t(
              "An Official Portal of the Government of India",
              "भारत सरकार का एक आधिकारिक पोर्टल",
              lang
            )}
          </span>
          <div className="flex items-center gap-1">
            {/* Accessibility: A- / A / A+ (govt-standard) */}
            <span className="hidden text-muted-foreground sm:inline">
              {t("Text size", "लिखाई आकार", lang)}:
            </span>
            <button
              type="button"
              onClick={cycleFontSize}
              title={fontTitle[fontSize]}
              className="gov-btn border border-border bg-card px-2 py-0.5 text-xs font-bold text-foreground hover:bg-secondary"
              aria-label={`${t("Text size", "लिखाई आकार", lang)}: ${fontTitle[fontSize]}`}
            >
              <span className="text-[10px]">A-</span>
            </button>
            <button
              type="button"
              onClick={cycleFontSize}
              title={fontTitle[fontSize]}
              className="gov-btn border border-border bg-card px-2 py-0.5 text-sm font-bold text-foreground hover:bg-secondary"
              aria-label={`${t("Text size", "लिखाई आकार", lang)}: ${fontTitle[fontSize]}`}
            >
              A
            </button>
            <button
              type="button"
              onClick={cycleFontSize}
              title={fontTitle[fontSize]}
              className="gov-btn border border-border bg-card px-2 py-0.5 text-base font-bold text-foreground hover:bg-secondary"
              aria-label={`${t("Text size", "लिखाई आकार", lang)}: ${fontTitle[fontSize]}`}
            >
              <span className="text-sm">A+</span>
            </button>
            <span className="mx-1 hidden text-muted-foreground sm:inline">|</span>
            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              title={t("High contrast", "उच्च कंट्रास्ट", lang)}
              className={cn(
                "gov-btn border px-2 py-0.5 text-xs font-semibold",
                highContrast
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              )}
            >
              {t("Contrast", "कंट्रास्ट", lang)}
            </button>
            <span className="mx-1 hidden text-muted-foreground sm:inline">|</span>
            {/* Language selector */}
            <select
              value={lang}
              onChange={(e) => useSeva.getState().setLang(e.target.value as Lang)}
              className="gov-btn border border-border bg-card px-2 py-0.5 text-xs font-semibold text-foreground hover:bg-secondary focus:outline-none focus:ring-1 focus:ring-primary"
              aria-label={t("Select language", "भाषा चुनें", lang)}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="ta">தமிழ்</option>
              <option value="te">తెలుగు</option>
              <option value="bn">বাংলা</option>
              <option value="mr">मराठी</option>
            </select>
          </div>
        </div>
      </div>

      {/* Navy masthead */}
      <div className="gov-masthead">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-4">
          <AshokaChakra size={48} className="shrink-0 text-primary-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wide text-primary-foreground/80">
              {t("Government of India", "भारत सरकार", lang)}
            </p>
            <h1 className="font-serif text-lg font-bold leading-tight text-primary-foreground sm:text-2xl">
              {t("SevaSaathi Portal", "सेवासाथी पोर्टल", lang)}
            </h1>
            <p className="text-[11px] text-primary-foreground/80 sm:text-xs">
              {t(
                "Ministry of Electronics, Information Technology & Citizen Services",
                "इलेक्ट्रॉनिकी, सूचना प्रौद्योगिकी एवं नागरिक सेवाएँ मंत्रालय",
                lang
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal navigation bar */}
      <nav className="border-b border-border bg-secondary" aria-label="Primary">
        <div className="mx-auto flex w-full max-w-6xl items-center px-4">
          <button
            type="button"
            className="gov-btn -ml-2 p-2 text-foreground sm:hidden"
            onClick={() => setNavOpen((v) => !v)}
            aria-expanded={navOpen}
            aria-label={t("Toggle menu", "मेन्यू खोलें/बंद करें", lang)}
          >
            {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <ul
            className={cn(
              "w-full sm:flex sm:items-center",
              navOpen ? "block" : "hidden sm:flex"
            )}
          >
            {NAV.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => go(item.id)}
                  className="gov-btn block w-full border-b border-transparent px-4 py-3 text-left text-sm font-semibold text-foreground no-underline hover:bg-background hover:underline sm:w-auto sm:border-b-2 sm:border-primary"
                >
                  {t(item.en, item.hi, lang)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
