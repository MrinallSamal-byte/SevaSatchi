"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Search,
  Loader2,
  GraduationCap,
  Hammer,
  Users,
  HandHeart,
  Sparkles,
  ShieldCheck,
  Wifi,
  Phone,
  ArrowRight,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { useTtsPlayer } from "@/hooks/use-tts-player";
import { fetchSchemes, fetchApplications } from "@/lib/api";
import type { SerializedScheme, SerializedApplication } from "@/lib/scheme";
import { Header } from "@/components/sevasaathi/header";
import { SchemeCard } from "@/components/sevasaathi/scheme-card";
import { SchemeDetailDialog } from "@/components/sevasaathi/scheme-detail-dialog";
import { EligibilityWizard } from "@/components/sevasaathi/eligibility-wizard";
import { MyApplications } from "@/components/sevasaathi/my-applications";
import { PrivacyNotice } from "@/components/sevasaathi/privacy-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Lazy-load below-the-fold, JS-heavy widgets to keep first paint fast on 2G.
const AssistantWidget = dynamic(
  () => import("@/components/sevasaathi/assistant-widget").then((m) => m.AssistantWidget),
  { ssr: false }
);
const SearchPanel = dynamic(
  () => import("@/components/sevasaathi/search-panel").then((m) => m.SearchPanel),
  { ssr: false, loading: () => null }
);

type Profile = {
  id: string;
  icon: React.ReactNode;
  labelEn: string;
  labelHi: string;
  match: (s: SerializedScheme) => boolean;
};

const PROFILES: Profile[] = [
  {
    id: "all",
    icon: <Users className="h-4 w-4" aria-hidden />,
    labelEn: "Everyone",
    labelHi: "सभी",
    match: () => true,
  },
  {
    id: "students",
    icon: <GraduationCap className="h-4 w-4" aria-hidden />,
    labelEn: "Students",
    labelHi: "छात्र",
    match: (s) =>
      s.audience.toLowerCase().includes("student") ||
      s.audience.toLowerCase().includes("class") ||
      s.category === "scholarship",
  },
  {
    id: "workers",
    icon: <Hammer className="h-4 w-4" aria-hidden />,
    labelEn: "Workers & Artisans",
    labelHi: "मज़दूर व कारीगर",
    match: (s) =>
      s.audience.toLowerCase().includes("worker") ||
      s.audience.toLowerCase().includes("artisan") ||
      s.audience.toLowerCase().includes("entrepreneur") ||
      s.audience.toLowerCase().includes("business") ||
      s.category === "job",
  },
  {
    id: "women",
    icon: <HandHeart className="h-4 w-4" aria-hidden />,
    labelEn: "Women & Girls",
    labelHi: "महिला व बालिका",
    match: (s) =>
      s.audience.toLowerCase().includes("women") ||
      s.audience.toLowerCase().includes("girl") ||
      s.title.toLowerCase().includes("women") ||
      s.title.toLowerCase().includes("beti") ||
      s.title.toLowerCase().includes("pragati"),
  },
  {
    id: "senior",
    icon: <ShieldCheck className="h-4 w-4" aria-hidden />,
    labelEn: "Senior Citizens",
    labelHi: "वरिष्ठ नागरिक",
    match: (s) =>
      s.audience.toLowerCase().includes("60") ||
      s.audience.toLowerCase().includes("bpl") ||
      s.audience.toLowerCase().includes("old"),
  },
];

const CATEGORIES = [
  { id: "all", labelEn: "All", labelHi: "सभी" },
  { id: "scholarship", labelEn: "Scholarships", labelHi: "छात्रवृत्ति" },
  { id: "welfare", labelEn: "Welfare", labelHi: "कल्याण" },
  { id: "job", labelEn: "Jobs & Skill", labelHi: "नौकरी व कौशल" },
] as const;

export default function Home() {
  const { lang, sessionId, voiceMode } = useSeva();
  const tts = useTtsPlayer();
  const [ttsActiveId, setTtsActiveId] = useState<string | null>(null);

  // Rehydrate persisted prefs on mount (skipHydration=true in store).
  useEffect(() => {
    void useSeva.persist.rehydrate();
  }, []);

  const [schemes, setSchemes] = useState<SerializedScheme[]>([]);
  const [schemesLoading, setSchemesLoading] = useState(true);
  const [apps, setApps] = useState<SerializedApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);

  const [category, setCategory] = useState<string>("all");
  const [profileId, setProfileId] = useState<string>("all");
  const [q, setQ] = useState("");

  const [selected, setSelected] = useState<SerializedScheme | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantScheme, setAssistantScheme] = useState<SerializedScheme | null>(null);

  // Load all schemes once.
  useEffect(() => {
    let active = true;
    (async () => {
      setSchemesLoading(true);
      try {
        const data = await fetchSchemes();
        if (active) setSchemes(data);
      } catch {
        if (active) setSchemes([]);
      } finally {
        if (active) setSchemesLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load this session's saved applications.
  useEffect(() => {
    let active = true;
    (async () => {
      setAppsLoading(true);
      try {
        const data = await fetchApplications(sessionId);
        if (active) setApps(data);
      } catch {
        if (active) setApps([]);
      } finally {
        if (active) setAppsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sessionId]);

  const profile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0];

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return schemes.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (!profile.match(s)) return false;
      if (ql) {
        const hay = [
          s.title,
          s.titleHi ?? "",
          s.description,
          s.benefit,
          s.audience,
          s.ministry,
          s.state,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
  }, [schemes, category, profile, q]);

  const featured = useMemo(
    () => schemes.filter((s) => s.featured).slice(0, 4),
    [schemes]
  );

  const openScheme = useCallback(
    (s: SerializedScheme) => {
      setSelected(s);
      setDialogOpen(true);
    },
    []
  );

  const onAppSaved = useCallback(
    (app: SerializedApplication) => {
      setApps((prev) => {
        const idx = prev.findIndex((a) => a.id === app.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = app;
          return copy;
        }
        return [app, ...prev];
      });
    },
    []
  );

  const onAskSaathi = useCallback(
    (s: SerializedScheme) => {
      setAssistantScheme(s);
      setAssistantOpen(true);
      setDialogOpen(false);
    },
    []
  );

  const existingApp = useMemo(
    () => (selected ? apps.find((a) => a.schemeId === selected.id) ?? null : null),
    [apps, selected]
  );

  const ttsApi = {
    play: tts.play,
    stop: tts.stop,
    playing: tts.playing,
    loading: tts.loading,
    activeId: ttsActiveId,
    setActiveId: setTtsActiveId,
  };

  return (
    <div id="top" className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border bg-saffron-gradient text-white">
          <div className="absolute inset-0 bg-green-band opacity-40" aria-hidden />
          <div className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {t(
                  "Sarkari yojana, scholarship & jobs — in your language",
                  "सरकारी योजना, छात्रवृत्ति व नौकरी — आपकी भाषा में",
                  lang
                )}
              </span>
              <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight drop-shadow-sm sm:text-4xl md:text-5xl">
                {t(
                  "Find the scheme meant for you. Apply step-by-step.",
                  "अपने लिए सही योजना खोजें। चरण-दर-चरण आवेदन करें।",
                  lang
                )}
              </h1>
              <p className="mt-3 max-w-xl text-sm text-white/90 sm:text-base">
                {t(
                  "Scholarships, welfare schemes and job-support from official portals — explained simply. Works on slow networks and basic phones.",
                  "आधिकारिक पोर्टल की छात्रवृत्ति, कल्याण योजना और नौकरी-सहायता — आसान शब्दों में। धीमे नेट और साधारण फ़ोन पर चलती है।",
                  lang
                )}
              </p>

              {/* Search */}
              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground/60" aria-hidden />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t("Search schemes, e.g. scholarship, e-SHRAM, Mudra…", "योजना खोजें, जैसे छात्रवृत्ति, ई-श्रम, मुद्रा…", lang)}
                    className="touch-lg h-12 rounded-xl border-0 bg-white pl-10 text-base text-foreground shadow-lg placeholder:text-foreground/50"
                    aria-label={t("Search schemes", "योजना खोजें", lang)}
                  />
                </div>
                <Button
                  onClick={() => {
                    document.getElementById("scheme-list")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="touch-lg h-12 gap-2 rounded-xl bg-foreground px-5 font-bold text-background hover:bg-foreground/90"
                >
                  {t("Browse", "देखें", lang)}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>

              {/* Trust badges */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/90">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                  {t("Official sources only", "केवल आधिकारिक स्रोत", lang)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wifi className="h-3.5 w-3.5" aria-hidden />
                  {t("Works on 2G/3G", "2G/3G पर चलती है", lang)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  {t("Basic Android ready", "साधारण एंड्रॉयड", lang)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Eligibility-checker wizard — primary discovery path for low-literacy users */}
        <EligibilityWizard
          schemes={schemes}
          loading={schemesLoading}
          onOpen={openScheme}
        />

        {/* Featured strip */}
        {featured.length > 0 && (
          <section className="mx-auto w-full max-w-6xl px-4 py-6">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-foreground">
              <Sparkles className="h-5 w-5 text-primary" aria-hidden />
              {t("Popular right now", "अभी लोकप्रिय", lang)}
            </h2>
            <div className="scroll-slim -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
              {featured.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => openScheme(s)}
                  className="flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-2xl" aria-hidden>
                    {s.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-bold text-foreground">
                      {lang === "hi" && s.titleHi ? s.titleHi : s.title}
                    </span>
                    {s.benefitAmount && (
                      <span className="mt-0.5 block text-xs font-semibold text-primary">
                        {s.benefitAmount}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Filters */}
        <section id="scheme-list" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-4">
          {/* Profile filter */}
          <div className="mb-3 flex flex-wrap gap-2">
            {PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProfileId(p.id)}
                className={cn(
                  "touch-lg inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
                  profileId === p.id
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-secondary/50"
                )}
              >
                {p.icon}
                {t(p.labelEn, p.labelHi, lang)}
              </button>
            ))}
          </div>

          {/* Category tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={cn(
                  "touch-lg rounded-lg px-3 py-1.5 text-sm font-bold transition-colors",
                  category === c.id
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/70"
                )}
              >
                {t(c.labelEn, c.labelHi, lang)}
              </button>
            ))}
            <span className="ml-auto text-sm text-muted-foreground">
              {schemesLoading
                ? t("Loading…", "लोड हो रहा…", lang)
                : `${filtered.length} ${filtered.length === 1 ? t("scheme", "योजना", lang) : t("schemes", "योजनाएँ", lang)}`}
            </span>
          </div>
        </section>

        {/* Scheme grid */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-8">
          {schemesLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-56 animate-pulse rounded-2xl border border-border bg-secondary/40"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
              <p className="text-4xl" aria-hidden>🔍</p>
              <p className="mt-2 font-semibold text-foreground">
                {t("No schemes match your filters", "आपके फ़िल्टर से कोई योजना नहीं मिली", lang)}
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {t(
                  "Try a different profile or category, or clear the search box.",
                  "कोई दूसरा प्रोफ़ाइल या श्रेणी चुनें, या खोज बॉक्स खाली करें।",
                  lang
                )}
              </p>
              <Button
                variant="outline"
                className="mt-4 rounded-xl"
                onClick={() => {
                  setQ("");
                  setCategory("all");
                  setProfileId("all");
                }}
              >
                {t("Reset filters", "फ़िल्टर हटाएँ", lang)}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((s) => (
                <SchemeCard
                  key={s.id}
                  scheme={s}
                  onOpen={openScheme}
                  tts={ttsApi}
                />
              ))}
            </div>
          )}
        </section>

        {/* My Applications */}
        <MyApplications
          applications={apps}
          loading={appsLoading}
          schemes={schemes}
          onReopen={openScheme}
        />

        {/* Live web search */}
        <SearchPanel />

        {/* Voice-mode nudge */}
        {voiceMode && (
          <div className="mx-auto w-full max-w-6xl px-4 pb-8">
            <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm text-primary">
              <Sparkles className="h-4 w-4" aria-hidden />
              {t(
                "Read-aloud is ON. Tap any 🔊 button to hear a scheme in simple words. Tap again to stop.",
                "सुनाएँ मोड चालू है। किसी भी 🔊 बटन को दबाकर योजना सुनें। रोकने के लिए फिर से दबाएँ।",
                lang
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer — sticky to bottom */}
      <footer className="mt-auto border-t border-border bg-secondary/50">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-saffron-gradient text-lg" aria-hidden>
                🪔
              </span>
              <div>
                <p className="text-sm font-extrabold text-foreground">
                  Seva<span className="text-primary">Saathi</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Helping every Indian reach the scheme meant for them.",
                    "हर भारतीय तक सही योजना पहुँचाने का प्रयास।",
                    lang
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden />
                {t("Data from official portals", "आधिकारिक पोर्टल से जानकारी", lang)}
              </span>
              <span>•</span>
              <span>
                {t(
                  "Always confirm deadlines on the official portal.",
                  "तिथि के लिए हमेशा आधिकारिक पोर्टल देखें।",
                  lang
                )}
              </span>
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            {t(
              "Disclaimer: SevaSaathi is an independent helper that summarises public information from Indian government portals (myScheme, e-SHRAM, UMANG, NCS, NSP, AICTE and others) in simple language. It is not affiliated with the Government of India. For authoritative details, eligibility and deadlines, always check the official portal linked on each scheme.",
              "अस्वीकरण: SevaSaathi एक स्वतंत्र सहायक है जो भारत सरकार के पोर्टल (myScheme, e-SHRAM, UMANG, NCS, NSP, AICTE आदि) की सार्वजनिक जानकारी को आसान भाषा में प्रस्तुत करता है। यह भारत सरकार से संबद्ध नहीं है। प्रामाणिक जानकारी, पात्रता व तिथि के लिए हमेशा प्रत्येक योजना पर दिए गए आधिकारिक पोर्टल पर जाँच करें।",
              lang
            )}
          </p>
        </div>
      </footer>

      {/* Floating AI Saathi assistant */}
      <AssistantWidget
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        contextScheme={assistantScheme}
      />

      {/* Scheme detail dialog */}
      <SchemeDetailDialog
        scheme={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        existing={existingApp}
        sessionId={sessionId}
        onAskSaathi={onAskSaathi}
        onApplicationSaved={onAppSaved}
      />

      {/* Privacy notice (DPDP-style, shows once) */}
      <PrivacyNotice />
    </div>
  );
}
