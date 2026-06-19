"use client";

import { Volume2, Square, Loader2, ArrowRight, BadgeCheck } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { CATEGORY_META, type SerializedScheme } from "@/lib/scheme";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = {
  scheme: SerializedScheme;
  onOpen: (s: SerializedScheme) => void;
  tts: {
    play: (text: string) => void;
    stop: () => void;
    playing: boolean;
    loading: boolean;
    activeId: string | null;
    setActiveId: (id: string | null) => void;
  };
};

export function SchemeCard({ scheme, onOpen, tts }: Props) {
  const { lang, voiceMode } = useSeva();
  const meta = CATEGORY_META[scheme.category] ?? CATEGORY_META.scholarship;
  const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
  const benefit =
    lang === "hi" && scheme.benefitHi ? scheme.benefitHi : scheme.benefit;

  const isActive = tts.activeId === scheme.id;

  const readAloud = () => {
    if (isActive && tts.playing) {
      tts.stop();
      tts.setActiveId(null);
      return;
    }
    const text = `${title}. ${benefit}. ${t(
      "Apply on " + scheme.portalName,
      "आवेदन करें " + scheme.portalName + " पर",
      lang
    )}`;
    tts.setActiveId(scheme.id);
    tts.play(text);
  };

  const handleOpen = () => {
    if (isActive) {
      tts.stop();
      tts.setActiveId(null);
    }
    onOpen(scheme);
  };

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md animate-seva-rise"
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary text-2xl"
          aria-hidden
        >
          {scheme.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className={cn("border", meta.chip, "font-semibold")}
            >
              {meta.icon} {t(meta.label, meta.labelHi, lang)}
            </Badge>
            {scheme.featured && (
              <Badge className="gap-1 bg-primary/15 font-semibold text-primary hover:bg-primary/15">
                <BadgeCheck className="h-3 w-3" /> {t("Popular", "लोकप्रिय", lang)}
              </Badge>
            )}
          </div>
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground">
            {title}
          </h3>
        </div>
      </div>

      <p className="line-clamp-2 text-sm text-muted-foreground">
        {lang === "hi" && scheme.descriptionHi ? scheme.descriptionHi : scheme.description}
      </p>

      <div className="rounded-lg bg-green-band px-3 py-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
          {t("Benefit", "लाभ", lang)}
        </p>
        <p className="line-clamp-2 text-sm font-medium text-foreground">{benefit}</p>
        {scheme.benefitAmount && (
          <p className="mt-0.5 text-sm font-extrabold text-primary">
            {scheme.benefitAmount}
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        <span className="font-semibold">{t("For", "किसके लिए", lang)}:</span>{" "}
        {scheme.audience}
      </p>

      <div className="mt-auto flex items-center gap-2 pt-1">
        <Button
          size="sm"
          onClick={handleOpen}
          className="touch-lg flex-1 gap-1.5 rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {t("View & Apply", "देखें व आवेदन", lang)}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={readAloud}
          className={cn(
            "touch-lg gap-1.5 rounded-xl border-border px-3",
            isActive && tts.playing && "border-primary text-primary"
          )}
          aria-label={t("Read aloud", "सुनाएँ", lang)}
          title={t("Read aloud", "सुनाएँ", lang)}
        >
          {isActive && tts.loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : isActive && tts.playing ? (
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden />
          )}
        </Button>
      </div>

      {voiceMode && !isActive && (
        <span className="sr-only">
          {t("Tap read aloud to hear this scheme", "सुनने के लिए सुनाएँ बटन दबाएँ", lang)}
        </span>
      )}
    </article>
  );
}
