"use client";

import { Volume2, VolumeX, Languages, Contrast, Type } from "lucide-react";
import { useSeva, t, type FontSize } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function Header() {
  const {
    lang,
    toggleLang,
    voiceMode,
    toggleVoice,
    fontSize,
    cycleFontSize,
    highContrast,
    toggleHighContrast,
  } = useSeva();

  const fontLabel: Record<FontSize, string> = {
    normal: "A",
    large: "A+",
    xlarge: "A++",
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        {/* Logo / brand */}
        <a href="#top" className="flex items-center gap-2 sm:gap-2.5" aria-label="SevaSaathi home">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl bg-saffron-gradient text-lg shadow-sm sm:h-10 sm:w-10 sm:text-xl"
            aria-hidden
          >
            🪔
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-foreground sm:text-lg">
              Seva<span className="text-primary">Saathi</span>
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">
              {t("Sarkari help, made simple", "सरकारी मदद, आसान भाषा में", lang)}
            </span>
          </span>
        </a>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {/* Font size cycler (A / A+ / A++) */}
          <Button
            variant="outline"
            size="sm"
            onClick={cycleFontSize}
            className="touch-lg gap-1 rounded-full border-border px-2.5 font-bold sm:px-3"
            aria-label={t(
              `Text size: ${fontSize}. Tap to change.`,
              `लिखाई आकार: ${fontSize}. बदलने के लिए दबाएँ।`,
              lang
            )}
            title={t("Text size", "लिखाई आकार", lang)}
          >
            <Type className="h-4 w-4" aria-hidden />
            <span className="text-xs font-extrabold">{fontLabel[fontSize]}</span>
          </Button>

          {/* High-contrast toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleHighContrast}
            className={cn(
              "touch-lg rounded-full border-border px-2.5 sm:px-3",
              highContrast && "border-foreground bg-foreground text-background hover:bg-foreground/90"
            )}
            aria-pressed={highContrast}
            aria-label={t("High contrast", "उच्च कंट्रास्ट", lang)}
            title={t("High contrast", "उच्च कंट्रास्ट", lang)}
          >
            <Contrast className="h-4 w-4" aria-hidden />
          </Button>

          {/* Voice / read-aloud mode */}
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-1.5 sm:px-3">
            <span className="hidden text-xs font-semibold text-muted-foreground sm:inline">
              {t("Read aloud", "सुनाएँ", lang)}
            </span>
            {voiceMode ? (
              <Volume2 className="h-4 w-4 text-primary" aria-hidden />
            ) : (
              <VolumeX className="h-4 w-4 text-muted-foreground" aria-hidden />
            )}
            <Switch
              checked={voiceMode}
              onCheckedChange={(v) => {
                toggleVoice();
                if (!v && typeof window !== "undefined") {
                  // stop any audio when turning off
                  document.querySelectorAll("audio").forEach((a) => (a.src = ""));
                }
              }}
              aria-label={t("Toggle read-aloud voice mode", "सुनाएँ मोड चालू/बंद", lang)}
            />
          </div>

          {/* Language toggle */}
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLang}
            className="touch-lg gap-1.5 rounded-full border-border px-2.5 font-semibold sm:px-3"
            aria-label={t("Switch language", "भाषा बदलें", lang)}
          >
            <Languages className="h-4 w-4" aria-hidden />
            <span>{lang === "en" ? "हिन्दी" : "English"}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
