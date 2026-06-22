"use client";

import { FolderOpen, CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import { useSeva, t } from "@/lib/store";
import type { SerializedApplication, SerializedScheme } from "@/lib/scheme";
import { CATEGORY_META } from "@/lib/scheme";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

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
    <section id="my-applications" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 border-b-2 border-primary pb-2">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {t("My Applications", "मेरे आवेदन", lang)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(
            "Saved application progress on this device. Select an entry to continue.",
            "इस डिवाइस पर सहेजी गई आवेदन प्रगति। जारी रखने हेतु कोई प्रविष्टि चुनें।",
            lang
          )}
        </p>
      </div>

      {loading ? (
        <div
          className="gov-section space-y-3 p-4"
          aria-busy="true"
          aria-label={t("Loading saved applications…", "सहेजे गए आवेदन लोड हो रहे हैं…", lang)}
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-4 w-6 bg-muted" />
              <Skeleton className="h-4 flex-1 bg-muted" />
              <Skeleton className="h-4 w-16 bg-muted" />
              <Skeleton className="h-2 w-24 bg-muted" />
            </div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="gov-section p-8 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="mt-2 font-semibold text-foreground">
            {t("No applications on record", "कोई आवेदन दर्ज नहीं", lang)}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {t(
              "Open any scheme in the directory above and complete the procedure steps. Your progress will be recorded here automatically.",
              "ऊपर दी गई निर्देशिका में कोई योजना खोलें और प्रक्रिया चरण पूरे करें। आपकी प्रगति यहाँ स्वतः दर्ज हो जाएगी।",
              lang
            )}
          </p>
        </div>
      ) : (
        <div className="gov-section overflow-x-auto">
          <table className="gov-table">
            <thead>
              <tr>
                <th style={{ width: "8%" }}>{t("Sr. No.", "क्र. सं.", lang)}</th>
                <th style={{ width: "42%" }}>{t("Scheme", "योजना", lang)}</th>
                <th style={{ width: "15%" }}>{t("Category", "श्रेणी", lang)}</th>
                <th style={{ width: "20%" }}>{t("Progress", "प्रगति", lang)}</th>
                <th style={{ width: "15%" }}>{t("Status", "स्थिति", lang)}</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app, i) => {
                const scheme = schemeById(app.schemeId);
                const total = scheme?.steps.length ?? 0;
                const done = app.completedSteps.length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                const isSubmitted = app.status === "submitted";
                const meta = app.schemeCategory ? CATEGORY_META[app.schemeCategory] : undefined;
                return (
                  <tr key={app.id} className="animate-gov-fade">
                    <td className="text-sm">{String(i + 1).padStart(2, "0")}</td>
                    <td>
                      <Link
                        href={`/schemes/${app.schemeSlug}`}
                        className="text-left font-semibold text-primary underline underline-offset-2 hover:decoration-2"
                      >
                        {app.schemeTitle}
                      </Link>
                    </td>
                    <td className="text-sm">
                      <span className="gov-mark">{meta?.mark ?? "—"}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Progress value={pct} className="h-1.5 flex-1" />
                        <span className="text-xs font-semibold text-foreground">
                          {done}/{total}
                        </span>
                      </div>
                    </td>
                    <td className="text-sm">
                      {isSubmitted ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-primary">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                          {t("Submitted", "जमा", lang)}
                        </span>
                      ) : done > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-accent">
                          <Clock className="h-3.5 w-3.5" aria-hidden />
                          {t("In progress", "प्रक्रिया में", lang)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{t("Not started", "प्रारंभ नहीं", lang)}</span>
                      )}
                      {app.referenceNumber && (
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">
                          {t("Ref", "संदर्भ", lang)}: {app.referenceNumber}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
