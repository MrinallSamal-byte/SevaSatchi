"use client";

import { useMemo, useState } from "react";
import { Search, ExternalLink, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSeva, t } from "@/lib/store";
import { CATEGORY_META, type SerializedScheme } from "@/lib/scheme";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  schemes: SerializedScheme[];
  loading: boolean;
  onOpen: (s: SerializedScheme) => void;
};

const CATEGORIES = [
  { id: "all", labelEn: "All Categories", labelHi: "सभी श्रेणियाँ" },
  { id: "scholarship", labelEn: "Scholarship", labelHi: "छात्रवृत्ति" },
  { id: "welfare", labelEn: "Welfare Scheme", labelHi: "कल्याण योजना" },
  { id: "job", labelEn: "Employment & Skill", labelHi: "रोज़गार व कौशल" },
] as const;

export function SchemeFinderTable({ schemes, loading, onOpen }: Props) {
  const { lang } = useSeva();
  const [category, setCategory] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return schemes.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (stateFilter !== "all") {
        // "All India" schemes always match; otherwise the scheme's state must include the filter.
        if (!s.state.toLowerCase().includes("all india") && !s.state.toLowerCase().includes(stateFilter.toLowerCase())) {
          return false;
        }
      }
      if (ql) {
        const hay = [s.title, s.titleHi ?? "", s.audience, s.ministry, s.benefit, s.state]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
  }, [schemes, category, stateFilter, q]);

  // Build the state list from the schemes' states.
  const STATES = useMemo(() => {
    const set = new Set<string>();
    for (const s of schemes) {
      if (s.state.toLowerCase().includes("all india")) continue;
      set.add(s.state);
    }
    return Array.from(set).sort();
  }, [schemes]);

  const today = new Date().toLocaleDateString(lang === "hi" ? "en-GB" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <section id="scheme-list" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      {/* Section header */}
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b-2 border-primary pb-2">
        <div>
          <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
            {t("Directory of Schemes", "योजनाओं की निर्देशिका", lang)}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t(
              "Central government scholarships, welfare schemes and employment-support programmes.",
              "केंद्र सरकार की छात्रवृत्ति, कल्याण योजना एवं रोज़गार-सहायता कार्यक्रम।",
              lang
            )}
          </p>
        </div>
        <span className="text-xs text-muted-foreground">
          {t("Last reviewed", "अंतिम समीक्षा", lang)}: {today}
        </span>
      </div>

      {/* Filter form */}
      <div className="gov-section mb-4">
        <div className="gov-section-header">
          <p className="text-xs font-bold uppercase tracking-wide text-foreground">
            {t("Search & Filter", "खोज एवं फ़िल्टर", lang)}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t(
                "Search by title, beneficiary, ministry…",
                "शीर्षक, लाभार्थी, मंत्रालय से खोजें…",
                lang
              )}
              className="h-10 border-border bg-background pl-8 text-sm"
              aria-label={t("Search schemes", "योजना खोजें", lang)}
              autoComplete="off"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="gov-btn h-10 border border-border bg-background px-3 text-sm font-medium text-foreground"
            aria-label={t("Filter by category", "श्रेणी से फ़िल्टर करें", lang)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {t(c.labelEn, c.labelHi, lang)}
              </option>
            ))}
          </select>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="gov-btn h-10 border border-border bg-background px-3 text-sm font-medium text-foreground"
            aria-label={t("Filter by state", "राज्य से फ़िल्टर करें", lang)}
          >
            <option value="all">{t("All states", "सभी राज्य", lang)}</option>
            {STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="mb-2 text-sm text-muted-foreground">
        {loading
          ? t("Loading records…", "रिकॉर्ड लोड हो रहे हैं…", lang)
          : t(
              `Showing ${rows.length} of ${schemes.length} schemes`,
              `${schemes.length} में से ${rows.length} योजनाएँ दिखाई जा रही हैं`,
              lang
            )}
      </p>

      {/* Formal table */}
      {loading ? (
        <div className="gov-section p-8 text-center text-sm text-muted-foreground">
          {t("Loading directory…", "निर्देशिका लोड हो रही है…", lang)}
        </div>
      ) : rows.length === 0 ? (
        <div className="gov-section p-8 text-center">
          <p className="text-sm text-foreground">
            {t("No records match the selected criteria.", "चुने गए मापदंड से कोई रिकॉर्ड मेल नहीं खाता।", lang)}
          </p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setCategory("all");
              setStateFilter("all");
            }}
            className="gov-btn mt-2 text-sm font-semibold text-primary underline"
          >
            {t("Reset filters", "फ़िल्टर हटाएँ", lang)}
          </button>
        </div>
      ) : (
        <div className="gov-section overflow-x-auto">
          <table className="gov-table">
            <thead>
              <tr>
                <th style={{ width: "8%" }}>{t("Cat.", "श्रेणी", lang)}</th>
                <th style={{ width: "34%" }}>{t("Scheme / Programme", "योजना / कार्यक्रम", lang)}</th>
                <th style={{ width: "22%" }}>{t("Ministry", "मंत्रालय", lang)}</th>
                <th style={{ width: "20%" }}>{t("Beneficiary", "लाभार्थी", lang)}</th>
                <th style={{ width: "10%" }}>{t("Benefit", "लाभ", lang)}</th>
                <th style={{ width: "6%" }} className="text-right">{t("Action", "कार्य", lang)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const meta = CATEGORY_META[s.category] ?? CATEGORY_META.scholarship;
                const title = lang === "hi" && s.titleHi ? s.titleHi : s.title;
                return (
                  <tr key={s.id} className="animate-gov-fade">
                    <td>
                      <span className="gov-mark">{meta.mark}</span>
                    </td>
                    <td>
                      <Link
                        href={`/schemes/${s.slug}`}
                        className="text-left font-semibold text-primary underline underline-offset-2 hover:decoration-2"
                      >
                        {title}
                      </Link>
                      {s.featured && (
                        <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-accent">
                          {t("Key Scheme", "प्रमुख योजना", lang)}
                        </span>
                      )}
                      <div className="mt-0.5 text-xs text-muted-foreground">{s.portalName}</div>
                    </td>
                    <td className="text-sm">{s.ministry}</td>
                    <td className="text-sm">{s.audience}</td>
                    <td className="text-sm font-semibold">{s.benefitAmount ?? "—"}</td>
                    <td className="text-right">
                      <Link
                        href={`/schemes/${s.slug}`}
                        className="gov-btn inline-flex items-center gap-0.5 border border-primary bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground no-underline hover:bg-primary/90"
                        aria-label={t("View details of", "विवरण देखें", lang) + " " + title}
                      >
                        {t("Details", "विवरण", lang)}
                        <ChevronRight className="h-3 w-3" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Source note */}
      <p className="mt-3 text-xs text-muted-foreground">
        {t(
          "Source: respective ministries and official portals. Beneficiaries are advised to verify details and deadlines on the official portal before applying.",
          "स्रोत: संबंधित मंत्रालय एवं आधिकारिक पोर्टल। लाभार्थियों से अनुरोध है कि आवेदन से पहले विवरण व अंतिम तिथि आधिकारिक पोर्टल पर पुष्टि कर लें।",
          lang
        )}{" "}
        <a
          href="https://www.myscheme.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 align-middle"
        >
          myScheme.gov.in <ExternalLink className="inline h-3 w-3" aria-hidden />
        </a>
      </p>
    </section>
  );
}
