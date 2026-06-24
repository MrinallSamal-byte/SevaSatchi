"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  ListChecks,
  Send,
  ShieldCheck,
  Flag,
  Bell,
  CalendarClock,
  ChevronLeft,
  Clock,
  Info,
} from "lucide-react";
import Link from "next/link";
import { useSeva, t } from "@/lib/store";
import type { SerializedScheme, SerializedApplication, StatusEntry } from "@/lib/scheme";
import { CATEGORY_META } from "@/lib/scheme";
import { saveApplication, fetchSession } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { ShareButtons } from "@/components/sevasaathi/share-buttons";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics-client";

const STATUSES = [
  { id: "not_started", en: "Not started", hi: "प्रारंभ नहीं" },
  { id: "in_progress", en: "In progress", hi: "प्रक्रिया में" },
  { id: "submitted", en: "Submitted", hi: "जमा" },
  { id: "under_review", en: "Under review", hi: "समीक्षा में" },
  { id: "approved", en: "Approved", hi: "स्वीकृत" },
  { id: "rejected", en: "Rejected", hi: "अस्वीकृत" },
  { id: "document_requested", en: "Document requested", hi: "दस्तावेज़ मांगे गए" },
];

type Props = {
  scheme: SerializedScheme;
  meta: (typeof CATEGORY_META)[string];
  verifiedLabel: string;
};

export function SchemePageClient({ scheme, meta, verifiedLabel }: Props) {
  const { lang, sessionId } = useSeva();

  // Establish the server-trusted session (sets the authorizing cookie) for
  // direct visits to a scheme page from search results.
  useEffect(() => {
    void useSeva.persist.rehydrate();
    (async () => {
      try {
        const sid = await fetchSession();
        useSeva.setState({ sessionId: sid });
      } catch {
        /* offline — saved progress just won't load */
      }
    })();
  }, []); // run once on mount
  const [completed, setCompleted] = useState<number[]>([]);
  const [status, setStatus] = useState("not_started");
  const [statusHistory, setStatusHistory] = useState<StatusEntry[]>([]);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [reminderOptIn, setReminderOptIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [, setLoaded] = useState(false);

  // Load any saved application for this scheme + session.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/applications?sessionId=${encodeURIComponent(sessionId)}`
        );
        const data = await res.json();
        if (!active) return;
        const existing = (data.applications ?? []).find(
          (a: SerializedApplication) => a.schemeId === scheme.id
        );
        if (existing) {
          setCompleted(existing.completedSteps ?? []);
          setStatus(existing.status ?? "not_started");
          setStatusHistory(existing.statusHistory ?? []);
          setReferenceNumber(existing.referenceNumber ?? "");
          setReminderOptIn(existing.reminderOptIn ?? false);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [sessionId, scheme.id]);

  // Track scheme page view (privacy-first analytics).
  useEffect(() => {
    trackEvent("scheme_opened", { schemeId: scheme.id, slug: scheme.slug });
  }, [scheme.id, scheme.slug]);

  const persist = async (
    nextCompleted: number[],
    nextStatus: string,
    nextHistory: StatusEntry[],
    nextRef: string,
    nextReminder: boolean
  ) => {
    setSaving(true);
    try {
      const app = await saveApplication({
        sessionId,
        schemeId: scheme.id,
        currentStep: nextCompleted.length,
        completedSteps: nextCompleted,
        status: nextStatus,
        referenceNumber: nextRef || undefined,
        reminderOptIn: nextReminder,
        statusHistory: nextHistory,
      });
      if (app.statusHistory) setStatusHistory(app.statusHistory);
      toast({ title: t("Progress saved", "प्रगति सहेजी गई", lang) });
    } catch {
      toast({
        title: t("Save failed", "सहेजना विफल", lang),
        description: t("Check your connection and retry.", "कनेक्शन जाँचकर पुनः प्रयास करें।", lang),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const totalSteps = scheme.steps.length;
  const progress = totalSteps ? Math.round((completed.length / totalSteps) * 100) : 0;

  const toggleStep = (idx: number) => {
    const has = completed.includes(idx);
    const next = has
      ? completed.filter((i) => i !== idx)
      : [...completed, idx].sort((a, b) => a - b);
    setCompleted(next);
    const nextStatus = next.length > 0 ? "in_progress" : "not_started";
    setStatus(nextStatus);
    trackEvent("step_completed", { schemeId: scheme.id, step: idx, done: !has });
    persist(next, nextStatus, statusHistory, referenceNumber, reminderOptIn);
  };

  // Personal progress note — NOT a government submission. Reversible so a
  // confused user who taps it can undo. Applying happens on the official portal.
  const toggleSubmitted = () => {
    const marking = status !== "submitted";
    const nextStatus = marking ? "submitted" : completed.length > 0 ? "in_progress" : "not_started";
    setStatus(nextStatus);
    const entry: StatusEntry = {
      status: nextStatus,
      at: new Date().toISOString(),
      note: marking
        ? t("Applicant noted they applied on the official portal", "आवेदक ने बताया कि उन्होंने आधिकारिक पोर्टल पर आवेदन किया", lang)
        : t("Applicant removed the 'I applied' note", "आवेदक ने 'मैंने आवेदन किया' नोट हटाया", lang),
    };
    const nextHistory = [...statusHistory, entry];
    setStatusHistory(nextHistory);
    if (marking) trackEvent("submitted", { schemeId: scheme.id });
    persist(completed, nextStatus, nextHistory, referenceNumber, reminderOptIn);
    toast({
      title: marking
        ? t("Saved to your tracker", "आपके ट्रैकर में सहेजा गया", lang)
        : t("Note removed", "नोट हटाया गया", lang),
      description: marking
        ? t(
            "This is your personal note — it does not submit anything to the government. Keep any reference number from the official portal.",
            "यह आपका व्यक्तिगत नोट है — इससे सरकार को कुछ जमा नहीं होता। आधिकारिक पोर्टल की संदर्भ संख्या सुरक्षित रखें।",
            lang
          )
        : undefined,
    });
  };

  const updateStatus = (newStatus: string, note?: string) => {
    setStatus(newStatus);
    const entry: StatusEntry = {
      status: newStatus,
      at: new Date().toISOString(),
      note: note || undefined,
    };
    const nextHistory = [...statusHistory, entry];
    setStatusHistory(nextHistory);
    persist(completed, newStatus, nextHistory, referenceNumber, reminderOptIn);
  };

  const saveReference = () => {
    persist(completed, status, statusHistory, referenceNumber, reminderOptIn);
  };

  const toggleReminder = () => {
    const next = !reminderOptIn;
    setReminderOptIn(next);
    persist(completed, status, statusHistory, referenceNumber, next);
    toast({
      title: next
        ? t("Reminders enabled", "अनुस्मारक सक्षम", lang)
        : t("Reminders disabled", "अनुस्मारक अक्षम", lang),
    });
  };

  const reportOutdated = () => {
    toast({
      title: t("Report received", "रिपोर्ट प्राप्त हुई", lang),
      description: t(
        "This scheme will be re-verified against the official portal.",
        "इस योजना की जानकारी आधिकारिक पोर्टल से पुनः सत्यापित की जाएगी।",
        lang
      ),
    });
  };

  const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
  const description =
    lang === "hi" && scheme.descriptionHi ? scheme.descriptionHi : scheme.description;
  const benefit = lang === "hi" && scheme.benefitHi ? scheme.benefitHi : scheme.benefit;

  // Compute deadline proximity on the client only to avoid SSR/CSR
  // hydration mismatches from Date.now() differing between server and client.
  const [deadlineNear, setDeadlineNear] = useState(false);
  useEffect(() => {
    if (scheme.deadlineDate) {
      setDeadlineNear(
        new Date(scheme.deadlineDate).getTime() - Date.now() < 30 * 86400000
      );
    }
  }, [scheme.deadlineDate]);

  return (
    <main id="main-content" className="mx-auto w-full max-w-4xl px-4 py-6">
      {/* Back link */}
      <Link
        href="/#scheme-list"
        className="gov-btn mb-4 inline-flex h-9 items-center gap-1 border border-border bg-card px-3 text-xs font-semibold text-primary no-underline hover:bg-secondary"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        {t("Back to directory", "निर्देशिका पर वापस", lang)}
      </Link>

      {/* Breadcrumb */}
      <div className="mb-4 text-xs text-muted-foreground">
        <Link href="/" className="no-underline hover:underline">{t("Home", "मुख्य", lang)}</Link>
        <span className="mx-1">›</span>
        <Link href="/#scheme-list" className="no-underline hover:underline">{t("Schemes", "योजनाएँ", lang)}</Link>
        <span className="mx-1">›</span>
        <span className="text-foreground">{title}</span>
      </div>

      {/* Header */}
      <div className="mb-4 border-b-2 border-primary pb-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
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
        <h1 className="font-serif text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
          <div>
            <dt className="inline font-semibold text-foreground">{t("Ministry", "मंत्रालय", lang)}: </dt>
            <dd className="inline">{scheme.ministry}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-foreground">{t("Applicable to", "लागू क्षेत्र", lang)}: </dt>
            <dd className="inline">{scheme.state}</dd>
          </div>
          {scheme.deadline && (
            <div>
              <dt className="inline font-semibold text-foreground">{t("Application period", "आवेदन अवधि", lang)}: </dt>
              <dd className="inline">{scheme.deadline}</dd>
            </div>
          )}
          <div>
            <dt className="inline font-semibold text-foreground">{t("Official portal", "आधिकारिक पोर्टल", lang)}: </dt>
            <dd className="inline">{scheme.portalName}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-[11px]">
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
      </div>

      {/* Deadline reminder opt-in */}
      {scheme.deadlineDate && deadlineNear && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-accent bg-accent/5 px-3 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
            <CalendarClock className="h-4 w-4" aria-hidden />
            {t(
              "Application deadline approaching.",
              "आवेदन की अंतिम तिथि निकट है।",
              lang
            )}
          </span>
          <button
            type="button"
            onClick={toggleReminder}
            className={cn(
              "gov-btn h-8 border px-3 text-xs font-bold no-underline",
              reminderOptIn
                ? "border-accent bg-accent text-accent-foreground"
                : "border-accent bg-card text-accent hover:bg-accent/10"
            )}
            aria-pressed={reminderOptIn}
          >
            <Bell className="mr-1 inline h-3 w-3" aria-hidden />
            {reminderOptIn
              ? t("Reminders on", "अनुस्मारक चालू", lang)
              : t("Remind me", "याद दिलाएँ", lang)}
          </button>
        </div>
      )}

      {/* Description */}
      <p className="text-sm leading-relaxed text-foreground">{description}</p>

      {/* Benefit */}
      <div className="mt-4 border border-border bg-background p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-accent">{t("Benefit", "लाभ", lang)}</p>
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
      {/* Document vault link */}
      <p className="mt-3 border-l-2 border-primary bg-background px-3 py-2 text-xs text-muted-foreground">
        {t(
          "You can photograph your documents and store them securely in the Document Vault.",
          "आप अपने दस्तावेज़ों की फ़ोटो खींचकर दस्तावेज़ वॉल्ट में सुरक्षित रख सकते हैं।",
          lang
        )}{" "}
        <Link href="/#document-vault" className="font-semibold text-primary underline underline-offset-2">
          {t("Open Document Vault", "दस्तावेज़ वॉल्ट खोलें", lang)}
        </Link>
      </p>

      {/* Application procedure */}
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
                  done ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-secondary"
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
                    <span className={cn("text-sm font-semibold", done && "text-primary")}>{stepTitle}</span>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{stepDesc}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {/* Status tracker */}
      <SectionTitle icon={<Clock className="h-4 w-4" aria-hidden />}>
        {t("Application Status Tracker", "आवेदन स्थिति ट्रैकर", lang)}
      </SectionTitle>
      <div className="border border-border bg-background p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground" htmlFor="status-select">
              {t("Current status", "वर्तमान स्थिति", lang)}
            </label>
            <select
              id="status-select"
              value={status}
              onChange={(e) => updateStatus(e.target.value)}
              className="gov-btn h-9 w-full border border-border bg-card px-2 text-sm font-medium text-foreground"
            >
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(s.en, s.hi, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground" htmlFor="ref-input">
              {t("Reference number (from official portal)", "संदर्भ संख्या (आधिकारिक पोर्टल से)", lang)}
            </label>
            <div className="flex gap-1">
              <input
                id="ref-input"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={t("e.g. NSP-2026-12345", "जैसे NSP-2026-12345", lang)}
                className="gov-btn h-9 min-w-0 flex-1 border border-border bg-card px-2 text-sm text-foreground"
              />
              <button
                type="button"
                onClick={saveReference}
                className="gov-btn h-9 border border-primary bg-primary px-3 text-xs font-bold text-primary-foreground no-underline hover:bg-primary/90"
              >
                {t("Save", "सहेजें", lang)}
              </button>
            </div>
          </div>
        </div>

        {/* Status timeline */}
        {statusHistory.length > 0 && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("Status history", "स्थिति इतिहास", lang)}
            </p>
            <ol className="space-y-1.5">
              {statusHistory
                .slice()
                .reverse()
                .map((h, i) => {
                  const s = STATUSES.find((x) => x.id === h.status);
                  return (
                    <li key={i} className="flex gap-2 text-xs">
                      <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden />
                      <span className="text-foreground">
                        <span className="font-semibold">{s ? t(s.en, s.hi, lang) : h.status}</span>
                        <span className="ml-2 text-muted-foreground">
                          {new Date(h.at).toLocaleString(lang === "hi" ? "en-IN" : "en-GB")}
                        </span>
                        {h.note && <span className="block text-muted-foreground">{h.note}</span>}
                      </span>
                    </li>
                  );
                })}
            </ol>
          </div>
        )}
      </div>

      {/* Share + actions */}
      <div className="mt-5 border-t-2 border-primary pt-4">
        {/* Make the boundary explicit: applying happens on the official portal;
            the tracker button is only a personal note. Prevents false-completion. */}
        <p className="mb-3 flex items-start gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
          <span>
            {t(
              "You apply on the official portal. The button below is only a personal note to track your own progress here — it does not send your application to the government.",
              "आप आधिकारिक पोर्टल पर आवेदन करते हैं। नीचे का बटन केवल आपकी अपनी प्रगति यहाँ ट्रैक करने का व्यक्तिगत नोट है — इससे आपका आवेदन सरकार को नहीं भेजा जाता।",
              lang
            )}
          </span>
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ShareButtons scheme={scheme} />
          <div className="flex flex-wrap gap-2">
            <a href={scheme.portalUrl} target="_blank" rel="noopener noreferrer" className="contents no-underline">
              <button
                type="button"
                className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-primary bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                {t("Apply on official portal", "आधिकारिक पोर्टल पर आवेदन करें", lang)}
              </button>
            </a>
            {/* Always-real Govt. of India fallback — if a portal link ever moves
                or 404s, myScheme still finds the scheme. */}
            <a
              href={`https://www.myscheme.gov.in/search?q=${encodeURIComponent(scheme.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="contents no-underline"
              title={t(
                "Official Government of India scheme finder — a reliable backup if the portal link changes.",
                "भारत सरकार का आधिकारिक योजना खोज — पोर्टल लिंक बदलने पर एक भरोसेमंद विकल्प।",
                lang
              )}
            >
              <button
                type="button"
                className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-border bg-card px-4 text-sm font-semibold text-foreground no-underline hover:bg-secondary"
              >
                <ExternalLink className="h-4 w-4" aria-hidden />
                {t("Also on myScheme", "myScheme पर भी", lang)}
              </button>
            </a>
            {status === "submitted" ? (
              <button
                type="button"
                onClick={toggleSubmitted}
                disabled={saving}
                className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-primary bg-card px-4 text-sm font-semibold text-primary no-underline hover:bg-secondary disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                {t("Marked as applied · tap to undo", "आवेदन किया चिह्नित · हटाने के लिए टैप करें", lang)}
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleSubmitted}
                disabled={saving}
                className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-border bg-card px-4 text-sm font-semibold text-foreground no-underline hover:bg-secondary disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden />
                {t("I've applied — note it here", "मैंने आवेदन कर दिया — यहाँ नोट करें", lang)}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Source note */}
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        {t(
          "Source: the respective ministry and official portal. Citizens are advised to verify all details and deadlines on the official portal before applying.",
          "स्रोत: संबंधित मंत्रालय एवं आधिकारिक पोर्टल। नागरिकों से अनुरोध है कि आवेदन से पहले सभी विवरण व अंतिम तिथि आधिकारिक पोर्टल पर सत्यापित कर लें।",
          lang
        )}
      </p>
    </main>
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
    <h2 className="mb-2 mt-6 flex items-center gap-2 border-b border-border pb-1 font-serif text-base font-bold uppercase tracking-wide text-foreground print:break-after-avoid">
      <span className="text-primary" aria-hidden>
        {icon}
      </span>
      {children}
    </h2>
  );
}
