"use client";

import { Volume2, VolumeX, Languages, Heart } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export function Header() {
  const { lang, toggleLang, voiceMode, toggleVoice } = useSeva();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
        {/* Logo / brand */}
        <a href="#top" className="flex items-center gap-2.5" aria-label="SevaSaathi home">
          <span
            className="grid h-10 w-10 place-items-center rounded-xl bg-saffron-gradient text-xl shadow-sm"
            aria-hidden
          >
            🪔
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight text-foreground">
              Seva<span className="text-primary">Saathi</span>
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">
              {t("Sarkari help, made simple", "सरकारी मदद, आसान भाषा में", lang)}
            </span>
          </span>
        </a>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {/* Voice / read-aloud mode */}
          <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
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
                  document
                    .querySelectorAll("audio")
                    .forEach((a) => (a.src = ""));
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
            className="touch-lg gap-1.5 rounded-full border-border px-3 font-semibold"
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
