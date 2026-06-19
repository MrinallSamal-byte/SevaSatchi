"use client";

import { FolderOpen, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { useSeva, t } from "@/lib/store";
import type { SerializedApplication, SerializedScheme } from "@/lib/scheme";
import { CATEGORY_META } from "@/lib/scheme";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = {
  applications: SerializedApplication[];
  loading: boolean;
  schemes: SerializedScheme[];
  onReopen: (scheme: SerializedScheme) => void;
};

export function MyApplications({ applications, loading, schemes, onReopen }: Props) {
  const { lang } = useSeva();

  const schemeById = (id: string) => schemes.find((s) => s.id === id);

  return (
    <section id="my-applications" className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-foreground sm:text-2xl">
            <FolderOpen className="h-6 w-6 text-primary" aria-hidden />
            {t("My Applications", "मेरे आवेदन", lang)}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t(
              "Your saved progress on this phone. Pick up where you left off.",
              "इस फ़ोन पर आपकी सहेजी गई प्रगति। जहाँ छोड़ा था वहाँ से शुरू करें।",
              lang
            )}
          </p>
        </div>
        {applications.length > 0 && (
          <Badge variant="secondary" className="rounded-full">
            {applications.length}{" "}
            {applications.length === 1 ? t("saved", "सहेजा", lang) : t("saved", "सहेजे", lang)}
          </Badge>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {t("Loading your applications…", "आपके आवेदन लोड हो रहे हैं…", lang)}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
          <p className="text-4xl" aria-hidden>📂</p>
          <p className="mt-2 font-semibold text-foreground">
            {t("No applications yet", "अभी कोई आवेदन नहीं", lang)}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {t(
              "Open any scheme above and tick the steps as you complete them — your progress will appear here automatically.",
              "ऊपर कोई योजना खोलें और चरण पूरे होने पर टिक करें — आपकी प्रगति यहाँ अपने आप दिखेगी।",
              lang
            )}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {applications.map((app) => {
            const scheme = schemeById(app.schemeId);
            const total = scheme?.steps.length ?? 0;
            const done = app.completedSteps.length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            const isSubmitted = app.status === "submitted";
            const meta = app.schemeCategory
              ? CATEGORY_META[app.schemeCategory]
              : undefined;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => scheme && onReopen(scheme)}
                className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-xl" aria-hidden>
                    {app.schemeIcon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-bold text-foreground">
                      {app.schemeTitle}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {meta && (
                        <Badge variant="outline" className={cn("border text-[10px] font-semibold", meta.chip)}>
                          {meta.icon} {t(meta.label, meta.labelHi, lang)}
                        </Badge>
                      )}
                      {isSubmitted ? (
                        <Badge className="gap-1 bg-accent/15 font-semibold text-accent hover:bg-accent/15">
                          <CheckCircle2 className="h-3 w-3" /> {t("Submitted", "जमा हो गया", lang)}
                        </Badge>
                      ) : done > 0 ? (
                        <Badge className="gap-1 bg-primary/15 font-semibold text-primary hover:bg-primary/15">
                          <Clock className="h-3 w-3" /> {t("In progress", "जारी", lang)}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {t("Not started", "शुरू नहीं किया", lang)}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {done}/{total} {t("steps done", "चरण पूरे", lang)}
                    </span>
                    <span className="font-bold text-foreground">{pct}%</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
