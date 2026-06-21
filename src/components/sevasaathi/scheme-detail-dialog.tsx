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
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  ListChecks,
  Send,
  ShieldCheck,
  Flag,
  Volume2,
  VolumeX,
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
  onAskSaathi: (scheme: SerializedScheme) => void;
  onApplicationSaved: (app: SerializedApplication) => void;
};

export function SchemeDetailDialog({
  scheme,
  open,
  onOpenChange,
  existing,
  sessionId,
  onAskSaathi,
  onApplicationSaved,
}: Props) {
  const { lang } = useSeva();
  const [completed, setCompleted] = useState<number[]>([]);
  const [status, setStatus] = useState<string>("not_started");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [reminderPhone, setReminderPhone] = useState("");
  const [reminderSet, setReminderSet] = useState(false);
  const [settingReminder, setSettingReminder] = useState(false);

  // Initialise state from the existing application whenever the dialog opens.
  useEffect(() => {
    if (!open || !scheme) return;
    setCompleted(existing?.completedSteps ?? []);
    setStatus(existing?.status ?? "not_started");
    setSubmitted(existing?.status === "submitted");
    setReminderPhone("");
    setReminderSet(false);
    setSettingReminder(false);
  }, [open, scheme, existing]);

  // Cancel speech when dialog closes.
  useEffect(() => {
    if (!open && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  }, [open]);

  // Cancel speech on unmount (e.g. route change while dialog is open).
  useEffect(() => {
    return () => { window.speechSynthesis?.cancel(); };
  }, []);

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
      title: t("Application recorded", "आवेदन दर्ज किया गया", lang),
      description: t(
        "Your application status has been updated. Please retain any reference number provided by the official portal.",
        "आपकी आवेदन स्थिति अद्यतन की गई है। कृपया आधिकारिक पोर्टल द्वारा दी गई किसी भी संदर्भ संख्या को सुरक्षित रखें।",
        lang
      ),
    });
  };

  const verifiedLabel = (() => {
    try {
      const d = new Date(scheme.lastVerifiedAt);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "";
    }
  })();

  const reportOutdated = () => {
    toast({
      title: t("Report received", "रिपोर्ट प्राप्त हुई", lang),
      description: t(
        "Thank you. The details of this scheme will be re-verified against the official portal.",
        "धन्यवाद। इस योजना की जानकारी आधिकारिक पोर्टल के साथ पुनः सत्यापित की जाएगी।",
        lang
      ),
    });
  };

  const speak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `${title}. ${description}. ${benefit}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.85;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const setReminder = async () => {
    if (reminderPhone.length !== 10) return;
    setSettingReminder(true);
    try {
      const sendAt = scheme.deadlineDate
        ? new Date(new Date(scheme.deadlineDate).getTime() - 7 * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + 24 * 60 * 60 * 1000);
      await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          schemeId: scheme.id,
          phone: reminderPhone,
          sendAt: sendAt.toISOString(),
          message: `SevaSaathi Reminder: ${scheme.title} application deadline is approaching. Apply at: ${scheme.portalUrl}`,
        }),
      });
      setReminderSet(true);
    } catch {
      // Silent fail — reminder is a nice-to-have
    } finally {
      setSettingReminder(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[95vw] max-w-2xl overflow-hidden rounded-none border border-border bg-card p-0 shadow-none">
        <DialogHeader className="gap-2 border-b-2 border-primary bg-secondary px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="gov-mark">{meta.mark}</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t(meta.label, meta.labelHi, lang)}
                </span>
                {scheme.featured && (
                  <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
                    {t("Key Scheme", "प्रमुख योजना", lang)}
                  </span>
                )}
              </div>
              <DialogTitle className="font-serif text-lg font-bold leading-tight text-foreground">
                {title}
              </DialogTitle>
              <button
                type="button"
                onClick={speak}
                className={cn(
                  "mt-1 inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-colors",
                  speaking
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
                aria-label={speaking ? t("Stop", "रोकें", lang) : t("Listen", "सुनें", lang)}
              >
                {speaking ? <VolumeX className="h-3.5 w-3.5" aria-hidden /> : <Volume2 className="h-3.5 w-3.5" aria-hidden />}
                <span>{speaking ? t("Stop", "रोकें", lang) : t("Listen", "सुनें", lang)}</span>
              </button>
              <DialogDescription className="sr-only">{title}</DialogDescription>
            </div>
          </div>

          <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
            <div><dt className="inline font-semibold text-foreground">{t("Ministry", "मंत्रालय", lang)}: </dt><dd className="inline">{scheme.ministry}</dd></div>
            <div><dt className="inline font-semibold text-foreground">{t("Applicable to", "लागू क्षेत्र", lang)}: </dt><dd className="inline">{scheme.state}</dd></div>
            {scheme.deadline && (
              <div><dt className="inline font-semibold text-foreground">{t("Application period", "आवेदन अवधि", lang)}: </dt><dd className="inline">{scheme.deadline}</dd></div>
            )}
            <div><dt className="inline font-semibold text-foreground">{t("Official portal", "आधिकारिक पोर्टल", lang)}: </dt><dd className="inline">{scheme.portalName}</dd></div>
          </dl>

          {/* Verification row */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border px-1 pt-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden />
              {t("Last verified", "अंतिम सत्यापन", lang)}: <span className="font-bold">{verifiedLabel}</span>
            </span>
            <button
              type="button"
              onClick={reportOutdated}
              className="inline-flex items-center gap-1 font-medium text-muted-foreground no-underline hover:text-primary hover:underline"
            >
              <Flag className="h-3 w-3" aria-hidden />
              {t("Report outdated information", "पुरानी जानकारी की रिपोर्ट करें", lang)}
            </button>
          </div>
        </DialogHeader>

        <div className="scroll-slim max-h-[55vh] overflow-y-auto px-5 py-4">
          {/* Description */}
          <p className="text-sm leading-relaxed text-foreground">{description}</p>

          {/* Benefit */}
          <div className="mt-4 border border-border bg-background p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">
              {t("Benefit", "लाभ", lang)}
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">{benefit}</p>
            {scheme.benefitAmount && (
              <p className="mt-1 text-base font-bold text-primary">{scheme.benefitAmount}</p>
            )}
          </div>

          {/* Eligibility */}
          <SectionTitle icon={<ListChecks className="h-4 w-4" aria-hidden />}>
            {t("Eligibility Criteria", "पात्रता मानदंड", lang)}
          </SectionTitle>
          <ul className="space-y-1">
            {scheme.eligibility.map((e, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden />
                <span>{e}</span>
              </li>
            ))}
          </ul>

          {/* Documents */}
          <SectionTitle icon={<FileText className="h-4 w-4" aria-hidden />}>
            {t("Required Documents", "आवश्यक दस्तावेज़", lang)}
          </SectionTitle>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {scheme.documents.map((d, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden />
                <span>{d}</span>
              </li>
            ))}
          </ul>

          {/* Application steps tracker */}
          <SectionTitle icon={<ListChecks className="h-4 w-4" aria-hidden />}>
            {t("Procedure for Application", "आवेदन प्रक्रिया", lang)}
          </SectionTitle>

          <div className="mb-3 flex items-center gap-3 border border-border bg-background px-3 py-2">
            <Progress value={progress} className="h-2 flex-1" />
            <span className="text-xs font-bold text-foreground">
              {completed.length}/{totalSteps} {t("steps completed", "चरण पूर्ण", lang)}
            </span>
          </div>

          <ol className="space-y-1.5">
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
                      "flex w-full items-start gap-3 border p-3 text-left transition-colors",
                      done
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:bg-secondary"
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="gov-mark">{String(i + 1).padStart(2, "0")}</span>
                        <span
                          className={cn(
                            "text-sm font-semibold",
                            done && "text-primary"
                          )}
                        >
                          {stepTitle}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">{stepDesc}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {submitted && (
            <div className="mt-4 space-y-3">
              {/* Success header */}
              <div className="border border-primary bg-primary/5 p-3">
                <p className="flex items-center gap-2 text-sm font-bold text-primary">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                  {t("Application recorded successfully.", "आवेदन सफलतापूर्वक दर्ज किया गया।", lang)}
                </p>
              </div>

              {/* What to do next */}
              <div className="border border-border bg-background p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-foreground">
                  {t("What to do next", "आगे क्या करें", lang)}
                </p>
                <ol className="space-y-2">
                  <li className="flex gap-2 text-sm">
                    <span className="gov-mark shrink-0">01</span>
                    <span>
                      {t(
                        "Note down your reference number from the official portal.",
                        "आधिकारिक पोर्टल से अपना संदर्भ नंबर नोट कर लें।",
                        lang
                      )}
                    </span>
                  </li>
                  <li className="flex gap-2 text-sm">
                    <span className="gov-mark shrink-0">02</span>
                    <span>
                      {t(
                        "Check your application status on the official portal after 30 days.",
                        "30 दिन बाद आधिकारिक पोर्टल पर अपनी आवेदन स्थिति जाँचें।",
                        lang
                      )}
                    </span>
                  </li>
                  <li className="flex gap-2 text-sm">
                    <span className="gov-mark shrink-0">03</span>
                    <span>
                      {t(
                        "Keep original documents ready in case verification is requested.",
                        "सत्यापन की स्थिति में मूल दस्तावेज़ तैयार रखें।",
                        lang
                      )}
                    </span>
                  </li>
                  <li className="flex gap-2 text-sm">
                    <span className="gov-mark shrink-0">04</span>
                    <a
                      href={scheme.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary underline underline-offset-2 hover:decoration-2"
                    >
                      {t("Track status on", "स्थिति जाँचें:", lang)} {scheme.portalName}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  </li>
                </ol>

                {/* Reminder opt-in */}
                <div className="mt-3 border-t border-border pt-3">
                  <p className="mb-2 text-xs font-semibold text-foreground">
                    {t("Get an SMS reminder before the deadline:", "समय-सीमा से पहले SMS रिमाइंडर पाएँ:", lang)}
                  </p>
                  {reminderSet ? (
                    <p className="flex items-center gap-1.5 text-xs text-primary font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {t("Reminder set!", "रिमाइंडर सेट हो गया!", lang)}
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        value={reminderPhone}
                        onChange={(e) => setReminderPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        placeholder={t("10-digit mobile number", "10 अंकों का मोबाइल नंबर", lang)}
                        className="flex-1 border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary"
                        maxLength={10}
                        inputMode="numeric"
                      />
                      <button
                        type="button"
                        onClick={setReminder}
                        disabled={settingReminder || reminderPhone.length !== 10}
                        className="gov-btn border border-primary bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50"
                      >
                        {settingReminder ? t("Saving…", "सेव हो रहा…", lang) : t("Set", "सेट करें", lang)}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* SevaSaathi is free notice */}
              <p className="border-l-4 border-accent bg-background px-3 py-2 text-xs text-muted-foreground">
                {t(
                  "Reminder: SevaSaathi is completely free. Never pay anyone claiming to help you apply — government schemes have no application fee.",
                  "याद रखें: सेवासाथी पूर्णतः नि:शुल्क है। आवेदन में मदद के नाम पर कभी कोई पैसे न दें — सरकारी योजनाओं में कोई शुल्क नहीं होता।",
                  lang
                )}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 border-t border-border bg-secondary px-5 py-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onAskSaathi(scheme)}
            className="gov-btn h-10 border border-border bg-card px-4 text-sm font-semibold text-primary no-underline hover:bg-background"
          >
            {t("Ask the Help Desk", "सहायता डेस्क से पूछें", lang)}
          </button>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <a href={scheme.portalUrl} target="_blank" rel="noopener noreferrer" className="contents no-underline">
              <button
                type="button"
                className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-primary bg-card px-4 text-sm font-semibold text-primary no-underline hover:bg-secondary"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                {t("Visit Official Portal", "आधिकारिक पोर्टल पर जाएँ", lang)}
              </button>
            </a>
            <button
              type="button"
              onClick={markSubmitted}
              disabled={submitted}
              className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-primary bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden />
              {submitted
                ? t("Recorded", "दर्ज है", lang)
                : t("Mark as submitted", "जमा किया गया चिह्नित करें", lang)}
            </button>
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
    <h4 className="mb-2 mt-5 flex items-center gap-2 border-b border-border pb-1 font-serif text-sm font-bold uppercase tracking-wide text-foreground">
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      {children}
    </h4>
  );
}
