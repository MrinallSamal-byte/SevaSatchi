"use client";

import { useMemo } from "react";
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
import { useSeva, t, tl, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { rankSchemes } from "@/lib/match";
import { SchemeCard } from "@/components/sevasaathi/scheme-card";
import { ActionPlan } from "@/components/sevasaathi/action-plan";
import { cn } from "@/lib/utils";

type Props = {
  schemes: SerializedScheme[];
  loading: boolean;
  onOpen: (s: SerializedScheme, q?: string) => void;
};

const ROLES = [
  { id: "student", icon: <GraduationCap className="h-5 w-5" />, en: "Student",              hi: "छात्र" },
  { id: "worker",  icon: <Hammer        className="h-5 w-5" />, en: "Worker / Artisan",      hi: "मज़दूर / कारीगर" },
  { id: "women",   icon: <HandHeart     className="h-5 w-5" />, en: "Woman / Girl",           hi: "महिला / बालिका" },
  { id: "senior",  icon: <ShieldCheck   className="h-5 w-5" />, en: "Senior citizen (60+)",  hi: "वरिष्ठ नागरिक (60+)" },
  { id: "other",   icon: <User          className="h-5 w-5" />, en: "Other / Not sure",       hi: "अन्य / पक्का नहीं" },
];

const AGES = [
  { id: "0-17",  en: "Under 18",   hi: "18 से कम" },
  { id: "18-45", en: "18–45",      hi: "18–45" },
  { id: "46-59", en: "46–59",      hi: "46–59" },
  { id: "60+",   en: "60 or above",hi: "60 या अधिक" },
];

const EDUS = [
  { id: "primary",   en: "Up to Class 5",        hi: "कक्षा 5 तक" },
  { id: "class8",    en: "Class 6–8",             hi: "कक्षा 6–8" },
  { id: "class10",   en: "Class 9–10",            hi: "कक्षा 9–10" },
  { id: "class12",   en: "Class 11–12",           hi: "कक्षा 11–12" },
  { id: "graduate",  en: "College / Graduate+",   hi: "कॉलेज / स्नातक+" },
];

const CATEGORIES = ["SC", "ST", "OBC", "EWS", "General"];

const INCOMES = [
  { v: 1,   en: "Up to ₹1 lakh",  hi: "₹1 लाख तक" },
  { v: 2.5, en: "₹1–2.5 lakh",   hi: "₹1–2.5 लाख" },
  { v: 8,   en: "₹2.5–8 lakh",   hi: "₹2.5–8 लाख" },
  { v: 100, en: "Above ₹8 lakh", hi: "₹8 लाख से अधिक" },
];

export function EligibilityWizard({ schemes, loading, onOpen }: Props) {
  const {
    lang,
    wizardStep: step,
    wizardProfile: profile,
    wizardShowResults: results,
    setWizardStep,
    setWizardProfile,
    setWizardShowResults,
    resetWizard,
  } = useSeva();

  const totalSteps = 5;

  const matches = useMemo(
    () => (results ? rankSchemes(schemes, profile, 6) : []),
    [results, schemes, profile]
  );

  const canNext = () => {
    if (step === 0) return !!profile.role;
    if (step === 1) return !!profile.age;
    if (step === 2) return !!profile.education;
    if (step === 3) return !!profile.category;
    return true;
  };

  const next = () => {
    if (step < totalSteps - 1) setWizardStep(step + 1);
    else setWizardShowResults(true);
  };
  const back = () => {
    if (results) { setWizardShowResults(false); return; }
    if (step > 0) setWizardStep(step - 1);
  };

  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <section id="eligibility" className="mx-auto w-full max-w-5xl scroll-mt-32 px-4 py-8">
      <div className="mb-4">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Eligibility Self-Assessment", "पात्रता स्व-आकलन")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {tt(
            "Answer 5 short questions — we will shortlist the schemes you are most likely eligible for.",
            "5 छोटे प्रश्नों के उत्तर दें — हम आपके लिए सबसे उपयुक्त योजनाएँ चुनेंगे।"
          )}
        </p>
      </div>

      <div className="gov-section">
        {/* Step indicator */}
        <div className="gov-section-header flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-foreground">
            {!results
              ? tt(`Step ${step + 1} of ${totalSteps}`, `चरण ${step + 1} / ${totalSteps}`)
              : tt("Your matches", "आपकी योजनाएँ")}
          </p>
          {results && (
            <button
              type="button"
              onClick={resetWizard}
              className="text-xs font-semibold text-primary underline underline-offset-2 hover:decoration-2"
            >
              {tt("Start over", "पुनः आरंभ करें")}
            </button>
          )}
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {tt("Loading schemes…", "योजनाएँ लोड हो रही हैं…")}
            </div>
          ) : !results ? (
            <>
              {/* Progress bar — flat, no rounding */}
              <div className="mb-5 flex gap-1.5">
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-1.5 flex-1 transition-colors",
                      i <= step ? "bg-primary" : "bg-secondary"
                    )}
                  />
                ))}
              </div>

              {step === 0 && (
                <Step title={tt("Who needs help?", "किसे सहायता चाहिए?")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ROLES.map((r, idx) => (
                      <Choice
                        key={r.id}
                        selected={profile.role === r.id}
                        onClick={() => setWizardProfile({ ...profile, role: r.id })}
                        icon={r.icon}
                        label={tt(r.en, r.hi)}
                        fullSpan={idx === ROLES.length - 1}
                      />
                    ))}
                  </div>
                </Step>
              )}

              {step === 1 && (
                <Step title={tt("Age group", "आयु वर्ग")}>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {AGES.map((a) => (
                      <Choice key={a.id} selected={profile.age === a.id}
                        onClick={() => setWizardProfile({ ...profile, age: a.id })}
                        label={tt(a.en, a.hi)} />
                    ))}
                  </div>
                </Step>
              )}

              {step === 2 && (
                <Step title={tt("Education level", "शिक्षा स्तर")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {EDUS.map((e) => (
                      <Choice key={e.id} selected={profile.education === e.id}
                        onClick={() => setWizardProfile({ ...profile, education: e.id })}
                        label={tt(e.en, e.hi)} />
                    ))}
                  </div>
                  {/* Free-text fallback */}
                  <OtherInput
                    label={tt("Not listed? Describe your situation:", "सूची में नहीं? अपनी स्थिति बताएँ:")}
                    placeholder={tt("e.g. Diploma, vocational course…", "जैसे: डिप्लोमा, व्यावसायिक कोर्स…")}
                    value={profile.educationOther ?? ""}
                    onChange={(v) => setWizardProfile({ ...profile, educationOther: v })}
                  />
                </Step>
              )}

              {step === 3 && (
                <Step title={tt("Social category", "सामाजिक श्रेणी")}>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {CATEGORIES.map((c) => (
                      <Choice key={c} selected={profile.category === c}
                        onClick={() => setWizardProfile({ ...profile, category: c })}
                        label={c} />
                    ))}
                  </div>
                </Step>
              )}

              {step === 4 && (
                <Step title={tt("Yearly family income", "वार्षिक पारिवारिक आय")}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {INCOMES.map((inc) => (
                      <Choice key={inc.v} selected={profile.incomeLakh === inc.v}
                        onClick={() => setWizardProfile({ ...profile, incomeLakh: inc.v })}
                        label={tt(inc.en, inc.hi)} />
                    ))}
                  </div>
                </Step>
              )}

              {/* Privacy note */}
              <p className="mt-4 border border-border bg-secondary px-3 py-2 text-[11px] text-muted-foreground">
                🔒 {tt(
                  "Your answers stay on this device and are never stored on our servers.",
                  "आपके उत्तर इसी डिवाइस पर रहते हैं और कभी सर्वर पर संग्रहीत नहीं होते।"
                )}
              </p>

              {/* Nav */}
              <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={back}
                    className="gov-btn inline-flex h-11 items-center gap-1.5 border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    {tt("Back", "पीछे")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={next}
                  disabled={!canNext()}
                  className="gov-btn ml-auto inline-flex h-11 items-center gap-1.5 bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                >
                  {step === totalSteps - 1
                    ? tt("Show my schemes", "मेरी योजनाएँ दिखाएँ")
                    : tt("Continue", "आगे")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </>
          ) : (
            /* Results */
            <div>
              <div className="mb-4 border border-primary bg-primary/5 px-3 py-2 text-sm font-semibold text-primary">
                {matches.length > 0
                  ? tt(`We found ${matches.length} scheme(s) that may suit you.`,
                       `हमें ${matches.length} योजनाएँ मिलीं जो आपके लिए उपयुक्त हो सकती हैं।`)
                  : tt("No close matches from your answers.",
                       "आपके उत्तरों से कोई करीबी मिलान नहीं मिला।")}
              </div>

              {matches.length === 0 ? (
                <p className="border border-border bg-background p-4 text-sm text-muted-foreground">
                  {tt("Please browse all help below, or ask the Help Desk.",
                     "कृपया नीचे सारी सहायता देखें, या सहायता डेस्क से संपर्क करें।")}
                </p>
              ) : (
                <>
                  <ActionPlan scheme={matches[0].scheme} onAsk={onOpen} />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {matches.map((m, i) => (
                      <SchemeCard key={m.scheme.id} scheme={m.scheme}
                        reasons={m.reasons} cautions={m.cautions}
                        rank={i + 1} onAsk={onOpen} />
                    ))}
                  </div>
                </>
              )}

              {profile.age === "0-17" && (
                <p className="mt-3 border border-accent/40 bg-accent/5 px-3 py-2 text-xs text-foreground">
                  {tt(
                    "As the applicant is under 18, a parent or guardian must apply on their behalf.",
                    "चूँकि आवेदक 18 वर्ष से कम है, माता-पिता या अभिभावक को उनकी ओर से आवेदन करना होगा।"
                  )}
                </p>
              )}

              <p className="mt-3 border-l-4 border-accent bg-background px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {tt(
                  "These are indicative matches, not a guarantee of eligibility. Final eligibility is decided by the concerned ministry after document verification.",
                  "ये संकेतक मिलान हैं, पात्रता की गारंटी नहीं। दस्तावेज़ सत्यापन के बाद संबंधित मंत्रालय द्वारा निर्धारित की जाती है।"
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
      <h3 className="mb-3 font-serif text-lg font-bold text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Choice({
  selected, onClick, icon, label, fullSpan,
}: {
  selected: boolean; onClick: () => void;
  icon?: React.ReactNode; label: string; fullSpan?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "gov-btn flex min-h-[52px] items-center gap-2 border p-3 text-left text-sm font-semibold transition-colors",
        fullSpan && "sm:col-span-2",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:bg-secondary"
      )}
      aria-pressed={selected}
    >
      {icon && <span aria-hidden>{icon}</span>}
      <span className="flex-1">{label}</span>
      {selected && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />}
    </button>
  );
}

function OtherInput({
  label, placeholder, value, onChange,
}: {
  label: string; placeholder: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="mt-3 border border-dashed border-border bg-secondary p-3">
      <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </div>
  );
}
