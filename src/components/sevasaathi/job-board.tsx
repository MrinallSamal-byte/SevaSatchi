"use client";

import { useEffect, useState } from "react";
import { Briefcase, MapPin, Clock, ExternalLink, CheckCircle2 } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedJob } from "@/lib/jobs";

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86_400_000);
}

/**
 * Real-time job board. Shows only currently-open opportunities (the API hides
 * expired/closed ones). Each card states role / employer / location / why-it-
 * fits / apply — the plain fields a job-seeker needs.
 */
export function JobBoard() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [jobs, setJobs] = useState<SerializedJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/jobs");
        const data = (await res.json()) as { success: boolean; jobs: SerializedJob[] };
        if (active && data.success) setJobs(data.jobs);
      } catch {
        /* leave empty */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!loading && jobs.length === 0) return null; // nothing open → hide section

  return (
    <section id="jobs" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 flex items-center gap-2">
        <Briefcase className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Jobs open right now", "अभी खुली नौकरियाँ")}
        </h2>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{tt("Loading…", "लोड हो रहा है…")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => {
            const dl = daysLeft(j.endDate);
            return (
              <article key={j.id} className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="mb-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                    {tt("Open", "खुला")}
                  </span>
                  {dl !== null && dl >= 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" aria-hidden />
                      {tt(`${dl} days left`, `${dl} दिन शेष`)}
                    </span>
                  )}
                </div>
                <h3 className="font-serif text-base font-bold text-foreground">{j.title}</h3>
                {j.employer && <p className="text-sm text-muted-foreground">{j.employer}</p>}
                {j.location && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {j.location}
                  </p>
                )}
                {j.eligibility && (
                  <p className="mt-2 line-clamp-3 text-xs text-foreground">
                    <span className="font-semibold">{tt("Who can apply: ", "कौन आवेदन कर सकता है: ")}</span>
                    {j.eligibility}
                  </p>
                )}
                <a
                  href={j.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
                >
                  {tt("Apply", "आवेदन करें")}
                  <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
