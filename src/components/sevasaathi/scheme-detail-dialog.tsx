"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Volume2,
  Square,
  Loader2,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  ListChecks,
  PartyPopper,
  Send,
  Save,
  Sparkles,
  MapPin,
  Building2,
  CalendarClock,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { CATEGORY_META, type SerializedScheme, type SerializedApplication } from "@/lib/scheme";
import { saveApplication } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Props = {
  scheme: SerializedScheme | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  existing: SerializedApplication | null;
  sessionId: string;
  tts: {
    play: (text: string) => void;
    stop: () => void;
    playing: boolean;
    loading: boolean;
    activeId: string | null;
    setActiveId: (id: string | null) => void;
  };
  onAskSaathi: (scheme: SerializedScheme) => void;
  onApplicationSaved: (app: SerializedApplication) => void;
};

export function SchemeDetailDialog({
  scheme,
  open,
  onOpenChange,
  existing,
  sessionId,
  tts,
  onAskSaathi,
  onApplicationSaved,
}: Props) {
  const { lang } = useSeva();
  const [completed, setCompleted] = useState<number[]>([]);
  const [status, setStatus] = useState<string>("not_started");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Initialise state from the existing application whenever the dialog opens.
  useEffect(() => {
    if (!open || !scheme) return;
    setCompleted(existing?.completedSteps ?? []);
    setStatus(existing?.status ?? "not_started");
    setSubmitted(existing?.status === "submitted");
  }, [open, scheme, existing]);

  const ttsActive = scheme ? tts.activeId === `detail-${scheme.id}` : false;

  const totalSteps = scheme?.steps.length ?? 0;
  const progress = useMemo(() => {
    if (totalSteps === 0) return 0;
    return Math.round((completed.length / totalSteps) * 100);
  }, [completed.length, totalSteps]);

  if (!scheme) return null;
  const meta = CATEGORY_META[scheme.category] ?? CATEGORY_META.scholarship;
  const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
  const description =
    lang === "hi" && scheme.descriptionHi ? scheme.descriptionHi : scheme.description;
  const benefit = lang === "hi" && scheme.benefitHi ? scheme.benefitHi : scheme.benefit;

  const persist = async (
    nextCompleted: number[],
    nextStatus: string
  ) => {
    setSaving(true);
    try {
      const app = await saveApplication({
        sessionId,
        schemeId: scheme.id,
        currentStep: nextCompleted.length,
        completedSteps: nextCompleted,
        status: nextStatus,
      });
      onApplicationSaved(app);
    } catch {
      toast({
        title: t("Couldn't save", "सेव नहीं हुआ", lang),
        description: t(
          "Please check your connection and try again.",
          "कृपया अपना कनेक्शन जाँचें और फिर कोशिश करें।",
          lang
        ),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleStep = (idx: number) => {
    const has = completed.includes(idx);
    const next = has ? completed.filter((i) => i !== idx) : [...completed, idx].sort((a, b) => a - b);
    setCompleted(next);
    const nextStatus =
      next.length === totalSteps ? "in_progress" : next.length > 0 ? "in_progress" : "not_started";
    setStatus(nextStatus);
    persist(next, nextStatus);
  };

  const markSubmitted = () => {
    setSubmitted(true);
    setStatus("submitted");
    persist(completed, "submitted");
    toast({
      title: t("Application submitted! 🎉", "आवेदन जमा हो गया! 🎉", lang),
      description: t(
        "Great job. Keep your reference number safe.",
        "शाबाश! अपना रेफरेंस नंबर सुरक्षित रखें।",
        lang
      ),
    });
  };

  const readAll = () => {
    if (ttsActive && tts.playing) {
      tts.stop();
      tts.setActiveId(null);
      return;
    }
    const stepText = scheme.steps
      .map((s, i) => `${i + 1}. ${lang === "hi" ? s.titleHi : s.title}`)
      .join(". ");
    const full = `${title}. ${description} ${benefit} ${t(
      "Application steps.",
      "आवेदन के चरण।",
      lang
    )} ${stepText}`;
    tts.setActiveId(`detail-${scheme.id}`);
    tts.play(full);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) tts.stop(); }}>
      <DialogContent className="max-h-[92vh] w-[95vw] max-w-2xl overflow-hidden rounded-2xl p-0">
        <DialogHeader className="gap-3 border-b border-border bg-secondary/40 px-5 py-4">
          <div className="flex items-start gap-3">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-card text-2xl shadow-sm"
              aria-hidden
            >
              {scheme.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className={cn("border font-semibold", meta.chip)}>
                  {meta.icon} {t(meta.label, meta.labelHi, lang)}
                </Badge>
                {scheme.featured && (
                  <Badge className="gap-1 bg-primary/15 font-semibold text-primary hover:bg-primary/15">
                    <Sparkles className="h-3 w-3" /> {t("Popular", "लोकप्रिय", lang)}
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-lg font-extrabold leading-tight text-foreground">
                {title}
              </DialogTitle>
              <DialogDescription className="sr-only">{title}</DialogDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={readAll}
              className={cn(
                "touch-lg shrink-0 gap-1.5 rounded-xl",
                ttsActive && tts.playing && "border-primary text-primary"
              )}
              aria-label={t("Read this scheme aloud", "इस योजना को सुनाएँ", lang)}
            >
              {ttsActive && tts.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : ttsActive && tts.playing ? (
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden />
              )}
              <span className="hidden sm:inline">
                {t("Listen", "सुनें", lang)}
              </span>
            </Button>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" aria-hidden /> {scheme.ministry}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> {scheme.state}
            </span>
            {scheme.deadline && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden /> {scheme.deadline}
              </span>
            )}
          </div>
        </DialogHeader>

        <div className="scroll-slim max-h-[55vh] overflow-y-auto px-5 py-4">
          {/* Description */}
          <p className="text-sm leading-relaxed text-foreground/90">{description}</p>

          {/* Benefit */}
          <div className="mt-4 rounded-xl bg-green-band p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">
              {t("What you get", "आपको क्या मिलेगा", lang)}
            </p>
            <p className="mt-0.5 text-sm font-medium text-foreground">{benefit}</p>
            {scheme.benefitAmount && (
              <p className="mt-0.5 text-base font-extrabold text-primary">
                {scheme.benefitAmount}
              </p>
            )}
          </div>

          {/* Eligibility */}
          <SectionTitle icon={<ListChecks className="h-4 w-4" aria-hidden />}>
            {t("Who can apply (eligibility)", "कौन आवेदन कर सकता है (पात्रता)", lang)}
          </SectionTitle>
          <ul className="space-y-1.5">
            {scheme.eligibility.map((e, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground/90">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                <span>{e}</span>
              </li>
            ))}
          </ul>

          {/* Documents */}
          <SectionTitle icon={<FileText className="h-4 w-4" aria-hidden />}>
            {t("Documents you will need", "ज़रूरी दस्तावेज़", lang)}
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {scheme.documents.map((d, i) => (
              <Badge
                key={i}
                variant="secondary"
                className="gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground"
              >
                <FileText className="h-3 w-3" aria-hidden /> {d}
              </Badge>
            ))}
          </div>

          {/* Application steps tracker */}
          <SectionTitle icon={<ListChecks className="h-4 w-4" aria-hidden />}>
            {t("Apply step-by-step", "चरण-दर-चरण आवेदन करें", lang)}
          </SectionTitle>

          {/* Progress */}
          <div className="mb-3 flex items-center gap-3">
            <Progress value={progress} className="h-2 flex-1" />
            <span className="text-xs font-bold text-muted-foreground">
              {completed.length}/{totalSteps}
            </span>
          </div>

          <ol className="space-y-2.5">
            {scheme.steps.map((step, i) => {
              const done = completed.includes(i);
              const stepTitle = lang === "hi" ? step.titleHi : step.title;
              const stepDesc = lang === "hi" ? step.descriptionHi : step.description;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => toggleStep(i)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                      done
                        ? "border-accent/40 bg-accent/10"
                        : "border-border bg-card hover:border-primary/40 hover:bg-secondary/50"
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                          {i + 1}
                        </span>
                        <span
                          className={cn(
                            "text-sm font-semibold",
                            done && "text-accent line-through decoration-accent/40"
                          )}
                        >
                          {stepTitle}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {stepDesc}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {submitted && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm font-medium text-accent">
              <PartyPopper className="h-5 w-5" aria-hidden />
              {t(
                "Marked as submitted. Well done!",
                "जमा किया गया। बहुत बढ़िया!",
                lang
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 border-t border-border bg-secondary/30 px-5 py-3 sm:flex-row sm:items-center">
          <Button
            variant="outline"
            onClick={() => onAskSaathi(scheme)}
            className="touch-lg w-full gap-1.5 rounded-xl sm:w-auto"
          >
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            {t("Ask Saathi about this", "साथी से पूछें", lang)}
          </Button>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled
              className="touch-lg hidden gap-1.5 rounded-xl sm:inline-flex"
              aria-hidden
            >
              <Save className="h-4 w-4" aria-hidden />
              {saving
                ? t("Saving…", "सेव हो रहा…", lang)
                : t("Saved", "सेव हो गया", lang)}
            </Button>
            <a href={scheme.portalUrl} target="_blank" rel="noopener noreferrer" className="contents">
              <Button
                variant="outline"
                className="touch-lg w-full gap-1.5 rounded-xl sm:w-auto"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                {t("Official Portal", "आधिकारिक पोर्टल", lang)}
              </Button>
            </a>
            <Button
              onClick={markSubmitted}
              disabled={submitted}
              className="touch-lg w-full gap-1.5 rounded-xl bg-accent font-semibold text-accent-foreground hover:bg-accent/90 sm:w-auto"
            >
              <Send className="h-4 w-4" aria-hidden />
              {submitted
                ? t("Submitted", "जमा हो गया", lang)
                : t("Mark as submitted", "जमा किया गया चिह्नित करें", lang)}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SectionTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <h4 className="mb-2 mt-5 flex items-center gap-2 text-sm font-bold text-foreground">
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      {children}
    </h4>
  );
}
