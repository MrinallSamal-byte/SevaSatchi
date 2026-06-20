"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  Hammer,
  HandHeart,
  ShieldCheck,
  User,
  Loader2,
} from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { CATEGORY_META } from "@/lib/scheme";
import { cn } from "@/lib/utils";

type Profile = {
  role: string; // student | worker | women | senior | other
  age: string; // "0-17" | "18-45" | "46-59" | "60+"
  education: string; // "primary" | "class8" | "class10" | "class12" | "graduate"
  category: string; // SC | ST | OBC | EWS | General
  incomeLakh: number; // annual family income in lakh
};

type Props = {
  schemes: SerializedScheme[];
  loading: boolean;
  onOpen: (s: SerializedScheme) => void;
};

const ROLES = [
  { id: "student", icon: <GraduationCap className="h-5 w-5" />, en: "Student", hi: "छात्र" },
  { id: "worker", icon: <Hammer className="h-5 w-5" />, en: "Worker / Artisan", hi: "मज़दूर / कारीगर" },
  { id: "women", icon: <HandHeart className="h-5 w-5" />, en: "Woman / Girl", hi: "महिला / बालिका" },
  { id: "senior", icon: <ShieldCheck className="h-5 w-5" />, en: "Senior citizen (60+)", hi: "वरिष्ठ नागरिक (60+)" },
  { id: "other", icon: <User className="h-5 w-5" />, en: "Other / Not sure", hi: "अन्य / पक्का नहीं" },
];

const AGES = [
  { id: "0-17", en: "Under 18", hi: "18 से कम" },
  { id: "18-45", en: "18–45", hi: "18–45" },
  { id: "46-59", en: "46–59", hi: "46–59" },
  { id: "60+", en: "60 or above", hi: "60 या अधिक" },
];

const EDUS = [
  { id: "primary", en: "Up to Class 5", hi: "कक्षा 5 तक" },
  { id: "class8", en: "Class 6–8", hi: "कक्षा 6–8" },
  { id: "class10", en: "Class 9–10", hi: "कक्षा 9–10" },
  { id: "class12", en: "Class 11–12", hi: "कक्षा 11–12" },
  { id: "graduate", en: "College / Graduate+", hi: "कॉलेज / स्नातक+" },
];

const CATEGORIES = ["SC", "ST", "OBC", "EWS", "General"];

const INCOMES = [
  { v: 1, en: "Up to ₹1 lakh", hi: "₹1 लाख तक" },
  { v: 2.5, en: "₹1–2.5 lakh", hi: "₹1–2.5 लाख" },
  { v: 8, en: "₹2.5–8 lakh", hi: "₹2.5–8 लाख" },
  { v: 100, en: "Above ₹8 lakh", hi: "₹8 लाख से अधिक" },
];

/** Heuristic matcher — scores each scheme against the user's profile. */
function scoreScheme(s: SerializedScheme, p: Profile): number {
  let score = 0;
  const aud = s.audience.toLowerCase();
  const elig = s.eligibility.join(" ").toLowerCase();
  const titleLow = s.title.toLowerCase();
  const hay = `${aud} ${elig} ${titleLow} ${s.description.toLowerCase()}`;

  // Role
  if (p.role === "student") {
    if (s.category === "scholarship") score += 3;
    if (/student|class|studying|matric|college|phd|school/.test(hay)) score += 2;
  } else if (p.role === "worker") {
    if (s.category === "job") score += 3;
    if (/worker|artisan|entrepreneur|business|unorganised|labour|skill/.test(hay)) score += 2;
  } else if (p.role === "women") {
    if (/women|girl|female|pragati|beti/.test(hay)) score += 4;
  } else if (p.role === "senior") {
    if (/60|old age|senior|bpl|pension/.test(hay)) score += 4;
  }

  // Age
  if (p.age === "0-17") {
    if (/class 1|class 8|pre-matric|class 10|nmms|class 7/.test(hay)) score += 2;
    if (/18\+|age 18|adult/.test(hay)) score -= 1;
  } else if (p.age === "60+") {
    if (/60|old age|senior/.test(hay)) score += 3;
  } else {
    // 18-59: most schemes apply
    score += 1;
  }

  // Education
  if (s.category === "scholarship") {
    if (p.education === "primary" && /pre-matric|class 1|class 8/.test(hay)) score += 2;
    if (p.education === "class8" && /pre-matric|class 8|nmms/.test(hay)) score += 2;
    if (p.education === "class10" && /post-matric|class 11|class 12/.test(hay)) score += 2;
    if (p.education === "class12" && /college|graduate|post-matric|sector/.test(hay)) score += 2;
    if (p.education === "graduate" && /college|graduate|post-grad|inspire|aicte/.test(hay)) score += 2;
  }

  // Category
  if (p.category !== "General") {
    if (hay.includes(p.category.toLowerCase())) score += 3;
  } else {
    // General category: slight boost to schemes open to all
    if (/general|all categories|any category/.test(hay)) score += 1;
  }

  // Income — penalise if user income clearly exceeds stated limit.
  const incomeMatch = elig.match(/(?:rs\.?\s?|₹)\s?([0-9.]+)\s?(lakh|lakhs)/);
  if (incomeMatch) {
    const limit = parseFloat(incomeMatch[1]);
    if (!isNaN(limit) && p.incomeLakh > limit) score -= 3;
    else if (!isNaN(limit) && p.incomeLakh <= limit) score += 2;
  }

  return score;
}

export function EligibilityWizard({ schemes, loading, onOpen }: Props) {
  const { lang } = useSeva();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>({
    role: "",
    age: "",
    education: "",
    category: "",
    incomeLakh: 2.5,
  });
  const [results, setResults] = useState<SerializedScheme[] | null>(null);

  const totalSteps = 5; // role, age, education, category, income

  const matches = useMemo(() => {
    if (!results) return [];
    return schemes
      .map((s) => ({ s, score: scoreScheme(s, profile) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((x) => x.s);
  }, [results, schemes, profile]);

  const reset = () => {
    setStep(0);
    setResults(null);
    setProfile({ role: "", age: "", education: "", category: "", incomeLakh: 2.5 });
  };

  const canNext = () => {
    if (step === 0) return !!profile.role;
    if (step === 1) return !!profile.age;
    if (step === 2) return !!profile.education;
    if (step === 3) return !!profile.category;
    return true; // income always has default
  };

  const next = () => {
    if (step < totalSteps - 1) setStep(step + 1);
    else setResults([]);
  };
  const back = () => {
    if (results) {
      setResults(null);
      return;
    }
    if (step > 0) setStep(step - 1);
  };

  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <section id="eligibility" className="mx-auto w-full max-w-3xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 border-b-2 border-primary pb-2">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Eligibility Self-Assessment", "पात्रता स्व-मूल्यांकन")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {tt(
            "Provide the following details. The portal will shortlist schemes you may be eligible for.",
            "निम्नलिखित विवरण दें। पोर्टल उन योजनाओं की सूची तैयार करेगा जिनके लिए आप पात्र हो सकते हैं।"
          )}
        </p>
      </div>

      <div className="gov-section">
        {/* Step indicator */}
        <div className="gov-section-header flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-foreground">
            {results === null
              ? tt(`Step ${step + 1} of ${totalSteps}`, `चरण ${step + 1} / ${totalSteps}`)
              : tt("Assessment Result", "मूल्यांकन परिणाम")}
          </p>
          {results !== null && (
            <button
              type="button"
              onClick={reset}
              className="text-xs font-semibold text-primary underline underline-offset-2 hover:decoration-2"
            >
              {tt("Start over", "पुनः आरंभ करें")}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5">
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {tt("Loading scheme records…", "योजना रिकॉर्ड लोड हो रहे हैं…")}
            </div>
          ) : results === null ? (
            <>
              {/* Progress bar */}
              <div className="mb-4 h-1 w-full border border-border bg-background">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
                />
              </div>

              {/* Step content */}
              {step === 0 && (
                <Step title={tt("Applicant Category", "आवेदक श्रेणी")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ROLES.map((r, idx) => (
                      <Choice
                        key={r.id}
                        selected={profile.role === r.id}
                        onClick={() => setProfile({ ...profile, role: r.id })}
                        icon={r.icon}
                        label={tt(r.en, r.hi)}
                        fullSpan={idx === ROLES.length - 1}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {step === 1 && (
                <Step title={tt("Age Group", "आयु वर्ग")}>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {AGES.map((a) => (
                      <Choice
                        key={a.id}
                        selected={profile.age === a.id}
                        onClick={() => setProfile({ ...profile, age: a.id })}
                        label={tt(a.en, a.hi)}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {step === 2 && (
                <Step title={tt("Educational Qualification", "शैक्षणिक योग्यता")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EDUS.map((e) => (
                      <Choice
                        key={e.id}
                        selected={profile.education === e.id}
                        onClick={() => setProfile({ ...profile, education: e.id })}
                        label={tt(e.en, e.hi)}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {step === 3 && (
                <Step title={tt("Social Category", "सामाजिक श्रेणी")}>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {CATEGORIES.map((c) => (
                      <Choice
                        key={c}
                        selected={profile.category === c}
                        onClick={() => setProfile({ ...profile, category: c })}
                        label={c}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {step === 4 && (
                <Step title={tt("Annual Family Income", "वार्षिक पारिवारिक आय")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {INCOMES.map((inc) => (
                      <Choice
                        key={inc.v}
                        selected={profile.incomeLakh === inc.v}
                        onClick={() => setProfile({ ...profile, incomeLakh: inc.v })}
                        label={tt(inc.en, inc.hi)}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {/* Nav */}
              <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={back}
                    className="gov-btn inline-flex h-10 items-center gap-1.5 border border-border bg-card px-4 text-sm font-semibold text-foreground no-underline hover:bg-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    {tt("Previous", "पिछला")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={next}
                  disabled={!canNext()}
                  className="gov-btn ml-auto inline-flex h-10 items-center gap-1.5 border border-primary bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90 disabled:opacity-50"
                >
                  {step === totalSteps - 1
                    ? tt("View matched schemes", "मिलान योजनाएँ देखें")
                    : tt("Next", "आगे")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </>
          ) : (
            // Results
            <div>
              <div className="mb-3 border border-primary bg-primary/5 px-3 py-2 text-sm font-semibold text-primary">
                {matches.length > 0
                  ? tt(
                      `${matches.length} scheme(s) identified as potentially suitable.`,
                      `${matches.length} योजनाएँ संभावित रूप से उपयुक्त पाई गईं।`
                    )
                  : tt(
                      "No schemes closely match the provided details.",
                      "दिए गए विवरणों से कोई योजना मेल नहीं खाती।"
                    )}
              </div>

              {matches.length === 0 ? (
                <p className="border border-border bg-background p-4 text-sm text-muted-foreground">
                  {tt(
                    "Please refer to the full Directory of Schemes below, or contact the Help Desk for assistance.",
                    "कृपया नीचे दी गई संपूर्ण योजना निर्देशिका देखें, या सहायता हेतु सहायता डेस्क से संपर्क करें।"
                  )}
                </p>
              ) : (
                <ol className="space-y-1.5">
                  {matches.map((s, i) => {
                    const meta = CATEGORY_META[s.category] ?? CATEGORY_META.scholarship;
                    const title = lang === "hi" && s.titleHi ? s.titleHi : s.title;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => onOpen(s)}
                          className="flex w-full items-center gap-3 border border-border bg-card p-3 text-left no-underline hover:bg-secondary"
                        >
                          <span className="gov-mark shrink-0">{String(i + 1).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                                {meta.mark} · {tt(meta.label, meta.labelHi)}
                              </span>
                            </span>
                            <span className="mt-0.5 block line-clamp-2 text-sm font-semibold text-primary underline underline-offset-2">
                              {title}
                            </span>
                            {s.benefitAmount && (
                              <span className="text-xs font-semibold text-foreground">
                                {s.benefitAmount}
                              </span>
                            )}
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
              <p className="mt-3 border-l-2 border-accent bg-background px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {tt(
                  "Note: These are indicative matches based on self-declared details, not a guarantee of eligibility. Final eligibility shall be determined by the concerned ministry or portal upon verification of documents.",
                  "नोट: ये स्व-घोषित विवरणों पर आधारित संकेतक मिलान हैं, पात्रता की गारंटी नहीं। अंतिम पात्रता दस्तावेज़ों के सत्यापन पर संबंधित मंत्रालय या पोर्टल द्वारा निर्धारित की जाएगी।"
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 border-b border-border pb-1 font-serif text-base font-bold text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Choice({
  selected,
  onClick,
  icon,
  label,
  fullSpan,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  label: string;
  fullSpan?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[44px] items-center gap-2 border p-3 text-left text-sm font-semibold transition-colors",
        fullSpan && "sm:col-span-2",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-secondary"
      )}
      aria-pressed={selected}
    >
      {icon && <span aria-hidden>{icon}</span>}
      <span className="flex-1">{label}</span>
      {selected && <CheckCircle2 className="h-4 w-4" aria-hidden />}
    </button>
  );
}
