"use client";

import { useMemo } from "react";
import { CalendarClock, Bell, ExternalLink } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { cn } from "@/lib/utils";

type Props = {
  schemes: SerializedScheme[];
};

type DeadlineRow = {
  scheme: SerializedScheme;
  date: Date;
  daysLeft: number;
};

export function UpcomingDeadlines({ schemes }: Props) {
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
      .filter((r) => r.daysLeft >= 0) // upcoming only
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 5);
  }, [schemes]);

  if (rows.length === 0) return null;

  const tt = (en: string, hi: string) => t(en, hi, lang);

  return (
    <section id="deadlines" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-6">
      <div className="mb-3 flex items-center gap-2 border-b-2 border-primary pb-2">
        <CalendarClock className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="font-serif text-lg font-bold text-foreground sm:text-xl">
          {tt("Upcoming Deadlines", "आगामी अंतिम तिथियाँ", lang)}
        </h2>
      </div>
      <div className="gov-section overflow-x-auto">
        <table className="gov-table">
          <thead>
            <tr>
              <th style={{ width: "55%" }}>{tt("Scheme", "योजना", lang)}</th>
              <th style={{ width: "20%" }}>{tt("Deadline", "अंतिम तिथि", lang)}</th>
              <th style={{ width: "15%" }}>{tt("Days left", "दिन शेष", lang)}</th>
              <th style={{ width: "10%" }}>{tt("Action", "कार्य", lang)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ scheme, date, daysLeft }) => {
              const title = lang === "hi" && scheme.titleHi ? scheme.titleHi : scheme.title;
              const urgent = daysLeft <= 14;
              return (
                <tr key={scheme.id}>
                  <td>
                    <a href={`/schemes/${scheme.slug}`} className="font-semibold text-primary underline underline-offset-2 hover:decoration-2">
                      {title}
                    </a>
                  </td>
                  <td className="text-sm">
                    {date.toLocaleDateString(lang === "hi" ? "en-IN" : "en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="text-sm">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-bold",
                        urgent ? "text-destructive" : "text-foreground"
                      )}
                    >
                      {urgent && <Bell className="h-3 w-3" aria-hidden />}
                      {daysLeft === 0
                        ? tt("Today", "आज", lang)
                        : `${daysLeft} ${daysLeft === 1 ? tt("day", "दिन", lang) : tt("days", "दिन", lang)}`}
                    </span>
                  </td>
                  <td>
                    <a
                      href={`/schemes/${scheme.slug}`}
                      className="gov-btn inline-flex items-center gap-0.5 border border-primary bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground no-underline hover:bg-primary/90"
                    >
                      {tt("Apply", "आवेदन", lang)}
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
