"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, ListChecks, MessageCircleQuestion, ArrowRight, TriangleAlert } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86_400_000);
}

/**
 * "Best next step" plan for the top-matched scheme — one calm, ordered set of
 * actions (Do today / This week / Deadline / Need help) instead of a wall of
 * options. From the original's #1 / #7 / #18 feature ideas.
 */
export function ActionPlan({ scheme: s, onAsk }: { scheme: SerializedScheme; onAsk?: (s: SerializedScheme, q?: string) => void }) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [aiQuery, setAiQuery] = useState("");

  const firstStep = s.steps[0];
  const firstStepText = firstStep ? (lang === "hi" ? firstStep.titleHi : firstStep.title) : tt("Open the official portal", "आधिकारिक पोर्टल खोलें");
  const topDocs = s.documents.slice(0, 3).join(", ");
  const dl = daysLeft(s.deadlineDate);
  const urgent = dl !== null && dl >= 0 && dl <= 14;
  const title = lang === "hi" && s.titleHi ? s.titleHi : s.title;

  return (
    <div className="mb-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
        {tt("Your next step", "आपका अगला कदम")}
      </p>
      <h3 className="mt-0.5 font-serif text-base font-bold text-foreground">{title}</h3>

      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex items-start gap-2">
          <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="font-semibold text-foreground">{tt("Do today: ", "आज करें: ")}</span>
            {firstStepText}
          </span>
        </li>
        {topDocs && (
          <li className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>
              <span className="font-semibold text-foreground">{tt("This week: ", "इस सप्ताह: ")}</span>
              {tt("Keep these ready — ", "ये तैयार रखें — ")}
              {topDocs}
            </span>
          </li>
        )}
        {urgent && (
          <li className="flex items-start gap-2 text-destructive">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              <span className="font-semibold">{tt("Deadline risk: ", "समय-सीमा जोखिम: ")}</span>
              {tt(`Only ${dl} days left — apply soon.`, `केवल ${dl} दिन शेष — जल्दी आवेदन करें।`)}
            </span>
          </li>
        )}
      </ul>

      <div className="mt-3 flex flex-col gap-3">
        <div className="flex gap-2">
          <Link
            href={`/schemes/${s.slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
          >
            {tt("Start now", "अभी शुरू करें")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {onAsk && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (aiQuery.trim()) {
                onAsk(s, aiQuery.trim());
                setAiQuery("");
              }
            }}
            className="flex flex-col gap-2 sm:flex-row border-t border-primary/20 pt-3"
          >
            <input
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder={tt("Ask AI about this scheme...", "इस योजना के बारे में AI से पूछें...")}
              className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary text-foreground"
            />
            <button
              type="submit"
              disabled={!aiQuery.trim()}
              className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 bg-primary text-primary-foreground px-4 text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
            >
              <MessageCircleQuestion className="h-4 w-4" />
              {tt("Search with AI", "AI से खोजें")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
