"use client";

import { useMemo } from "react";
import { CalendarClock } from "lucide-react";
import Link from "next/link";
import { useSeva, t } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { cn } from "@/lib/utils";
import { SectionPanel, PanelSkeleton, PanelEmpty } from "@/components/sevasaathi/section-panel";

type Props = {
  schemes: SerializedScheme[];
  loading?: boolean;
};

type DeadlineRow = {
  scheme: SerializedScheme;
  date: Date;
  daysLeft: number;
};

export function UpcomingDeadlines({ schemes, loading = false }: Props) {
  const { lang } = useSeva();

  const rows = useMemo<DeadlineRow[]>(() => {
    const now = Date.now();
    return schemes
      .filter((s) => s.deadlineDate)
      .map((s) => {
        const date = new Date(s.deadlineDate as string);
        const daysLeft = Math.ceil((date.getTime() - now) / 86400000);
        return { scheme: s, date, daysLeft };
      })
      .filter((r) => r.daysLeft >= 0 && r.daysLeft <= 60) // closing within 60 days
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 12);
  }, [schemes]);

  return (
    <SectionPanel
      icon={<CalendarClock className="h-5 w-5 text-primary" aria-hidden />}
      title={t("Upcoming deadlines", "आगामी अंतिम तिथियाँ", lang)}
      subtitle={t("Schemes closing in the next 60 days", "अगले 60 दिनों में बंद होने वाली योजनाएँ", lang)}
    >
      {loading ? (
        <PanelSkeleton />
      ) : rows.length === 0 ? (
        <PanelEmpty
          text={t(
            "No deadlines in the next 60 days. Please check back soon.",
            "अगले 60 दिनों में कोई अंतिम तिथि नहीं। कृपया बाद में देखें।",
            lang
          )}
        />
      ) : (
        <ul className="scroll-slim max-h-[22rem] space-y-2.5 overflow-y-auto pr-1">
          {rows.map(({ scheme, date, daysLeft }, i) => {
            const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
            const nearest = i === 0; // soonest deadline gets the highlight
            const dateStr = date.toLocaleDateString(lang === "hi" ? "en-IN" : "en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            return (
              <li key={scheme.id}>
                <Link
                  href={`/schemes/${scheme.slug}`}
                  className={cn(
                    "flex items-start justify-between gap-3 rounded-xl border p-3.5 no-underline transition-colors",
                    nearest
                      ? "border-accent bg-[oklch(0.96_0.03_145)] ring-1 ring-accent/40"
                      : "border-border bg-card hover:bg-secondary"
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-foreground">{title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {scheme.portalName}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block whitespace-nowrap text-sm font-semibold text-foreground">
                      {dateStr}
                    </span>
                    <span className="mt-1 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                      {daysLeft === 0
                        ? t("Today", "आज", lang)
                        : t(`${daysLeft}d left`, `${daysLeft} दिन शेष`, lang)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionPanel>
  );
}
