"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Flag,
  MessageCircleQuestion,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useSeva, t, type Lang } from "@/lib/store";
import { CATEGORY_META, type SerializedScheme } from "@/lib/scheme";
import type { Bilingual } from "@/lib/match";
import { cn } from "@/lib/utils";
import { submitFeedback } from "@/lib/api";

type Props = {
  scheme: SerializedScheme;
  reasons?: Bilingual[];
  cautions?: Bilingual[];
  rank?: number;
  onAsk?: (s: SerializedScheme, q?: string) => void;
};

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86_400_000);
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function SchemeCard({ scheme: s, reasons, cautions, rank, onAsk }: Props) {
  const { lang, sessionId } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const saved = useSeva((st) => st.saved.includes(s.slug));
  const toggleSaved = useSeva((st) => st.toggleSaved);
  const [expanded, setExpanded] = useState(false);
  const [reported, setReported] = useState(false);

  const reportOutdated = async () => {
    if (reported) return;
    try {
      await submitFeedback({
        sessionId: sessionId || undefined,
        kind: "outdated_scheme",
        schemeId: s.id,
        message: `Scheme "${s.title}" data appears to be outdated.`,
      });
    } catch { /* silent */ }
    setReported(true);
  };

  const meta = CATEGORY_META[s.category] ?? CATEGORY_META.scholarship;
  const title = lang === "hi" && s.titleHi ? s.titleHi : s.title;
  const dl = daysLeft(s.deadlineDate);
  const urgent = dl !== null && dl >= 0 && dl <= 14;
  const topReason = reasons && reasons.length > 0 ? reasons[0] : null;

  /* Accent colour on the left border — gold for top-rank, navy otherwise */
  const accentBorder = rank === 1 ? "border-l-4 border-l-[var(--accent)]" : "border-l-4 border-l-primary";

  return (
    <article
      className={cn(
        "gov-section flex flex-col transition-colors hover:bg-secondary/30",
        accentBorder
      )}
    >
      {/* ── Header row ───────────────────────────────────────── */}
      <div className="gov-section-header flex items-center gap-2">
        {rank !== undefined && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-primary text-xs font-bold text-primary-foreground">
            {rank}
          </span>
        )}
        {/* Institutional letter-badge (gov-mark style) */}
        <span className="gov-mark">{meta.label.slice(0, 4).toUpperCase()}</span>
        <span className="text-xs font-semibold uppercase tracking-wide text-foreground">
          {tt(meta.label, meta.labelHi)}
        </span>
        {urgent && (
          <span className="ml-auto inline-flex items-center gap-1 border border-destructive/40 bg-destructive/5 px-2 py-0.5 text-[11px] font-bold text-destructive">
            <Clock className="h-3 w-3" aria-hidden />
            {tt(`${dl} days left`, `${dl} दिन शेष`)}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-0 p-4">
        {/* ── Name + amount ─────────────────────────────────── */}
        <h3 className="font-serif text-base font-bold leading-snug text-foreground">{title}</h3>
        {s.benefitAmount && (
          <p className="mt-1 text-sm font-bold text-accent-foreground">{s.benefitAmount}</p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">{s.ministry}</p>

        {/* Trust signal */}
        <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3 w-3 text-primary" aria-hidden />
          <span>{tt("Verified", "सत्यापित")} {fmtDate(s.lastVerifiedAt)}</span>
          <span aria-hidden>·</span>
          <span>{tt("Source", "स्रोत")}: {s.portalName}</span>
        </p>

        {/* ── Why it matches ────────────────────────────────── */}
        {topReason && (
          <div className="mt-3 border border-primary/20 bg-primary/5 p-2.5">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-primary">
              {tt("Why it suits you", "यह आपके लिए क्यों")}
            </p>
            <ul className="space-y-1">
              {(reasons ?? []).slice(0, expanded ? undefined : 2).map((r, i) => (
                <li key={i} className="flex items-start gap-1.5 text-xs text-foreground">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                  <span>{tt(r.en, r.hi)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Documents needed ──────────────────────────────── */}
        {s.documents.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <FileText className="h-3.5 w-3.5" aria-hidden />
              {tt("What you need", "क्या चाहिए")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {s.documents.slice(0, expanded ? s.documents.length : 3).map((doc, i) => (
                <span key={i} className="border border-border bg-card px-2 py-0.5 text-[11px] text-foreground">
                  {doc}
                </span>
              ))}
              {!expanded && s.documents.length > 3 && (
                <span className="border border-border bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                  +{s.documents.length - 3} {tt("more", "और")}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── Cautions ──────────────────────────────────────── */}
        {cautions && cautions.length > 0 && (
          <div className="mt-3 flex items-start gap-1.5 border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{tt(cautions[0].en, cautions[0].hi)}</span>
          </div>
        )}

        {/* ── Expanded details ──────────────────────────────── */}
        {expanded && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            {s.eligibility.length > 0 && (
              <div>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {tt("Eligibility", "पात्रता")}
                </p>
                <ul className="list-inside list-disc space-y-0.5 text-xs text-foreground">
                  {s.eligibility.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {tt("Deadline", "अंतिम तिथि")}: {s.deadline ?? tt("Open all year", "वर्ष भर खुला")}
              {" · "}
              {tt(`${s.steps.length} steps to apply`, `आवेदन के ${s.steps.length} चरण`)}
            </p>
          </div>
        )}

        {/* ── Actions ───────────────────────────────────────── */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={`/schemes/${s.slug}`}
            className="gov-btn inline-flex h-11 flex-1 items-center justify-center gap-1.5 bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
          >
            {tt("View & Apply", "देखें व आवेदन करें")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>

          <button
            type="button"
            onClick={() => toggleSaved(s.slug)}
            aria-label={saved ? tt("Remove from saved", "सहेजे से हटाएँ") : tt("Save", "सहेजें")}
            aria-pressed={saved}
            className={cn(
              "gov-btn inline-flex h-11 w-11 items-center justify-center border",
              saved
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-foreground hover:bg-secondary"
            )}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}
          </button>

          {onAsk && (
            <button
              type="button"
              onClick={() => onAsk(s)}
              aria-label={tt("Ask the Help Desk", "सहायता डेस्क से पूछें")}
              className="gov-btn inline-flex h-11 w-11 items-center justify-center border border-border bg-card text-foreground hover:bg-secondary"
            >
              <MessageCircleQuestion className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        {/* ── View more / report ────────────────────────────── */}
        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            aria-expanded={expanded}
          >
            {expanded ? tt("View less", "कम देखें") : tt("View more", "और देखें")}
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} aria-hidden />
          </button>
          <button
            type="button"
            onClick={reportOutdated}
            disabled={reported}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-destructive disabled:cursor-default disabled:text-primary"
            aria-label={tt("Report outdated information", "पुरानी जानकारी रिपोर्ट करें")}
          >
            <Flag className="h-3 w-3" aria-hidden />
            {reported ? tt("Reported — thank you", "रिपोर्ट की — धन्यवाद") : tt("Outdated?", "पुरानी?")}
          </button>
        </div>
      </div>
    </article>
  );
}
