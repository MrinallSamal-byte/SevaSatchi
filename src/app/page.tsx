"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSeva, t, tl } from "@/lib/store";
import { scrollToId } from "@/lib/utils";
import { fetchSchemes, fetchApplications, fetchSession } from "@/lib/api";
import { setAnalyticsSession, trackEvent } from "@/lib/analytics-client";
import type { SerializedScheme } from "@/lib/scheme";
import { Header } from "@/components/sevasaathi/header";
import { SchemeResults } from "@/components/sevasaathi/scheme-results";
import { IntentChooser, type IntentFilter } from "@/components/sevasaathi/intent-chooser";
import { JobBoard } from "@/components/sevasaathi/job-board";
import { EligibilityWizard } from "@/components/sevasaathi/eligibility-wizard";
import { HeroLiveSearch } from "@/components/sevasaathi/hero-live-search";
import { MyApplications } from "@/components/sevasaathi/my-applications";
import { SavedSchemes } from "@/components/sevasaathi/saved-schemes";
import { UpcomingDeadlines } from "@/components/sevasaathi/upcoming-deadlines";
import { DocumentReadiness } from "@/components/sevasaathi/document-readiness";
import { DocumentVault } from "@/components/sevasaathi/document-vault";
import { FamilyMode } from "@/components/sevasaathi/family-mode";
import { NewsFeed } from "@/components/sevasaathi/news-feed";
import { InstallPrompt } from "@/components/sevasaathi/install-prompt";
import { PrivacyNotice } from "@/components/sevasaathi/privacy-notice";
import { AshokaChakra } from "@/components/ashoka-chakra";
import { WidgetErrorBoundary } from "@/components/widget-error-boundary";

// Lazy-load only the heaviest widgets (assistant + search panel).
const AssistantWidget = dynamic(
  () => import("@/components/sevasaathi/assistant-widget").then((m) => m.AssistantWidget),
  { ssr: false }
);
const SearchPanel = dynamic(
  () => import("@/components/sevasaathi/search-panel").then((m) => m.SearchPanel),
  { ssr: false, loading: () => null }
);

export default function Home() {
  const { lang, sessionId } = useSeva();

  // Rehydrate persisted prefs, then establish the server-trusted session.
  // The session id + its authorizing cookie come from the server (/api/session),
  // never generated on the client — see lib/session.ts.
  useEffect(() => {
    void useSeva.persist.rehydrate();
    (async () => {
      try {
        const sid = await fetchSession();
        useSeva.setState({ sessionId: sid });
        setAnalyticsSession(sid);
      } catch {
        /* offline / server unavailable — per-user features stay disabled */
      }
      trackEvent("page_view", { page: "home" });
    })();
  }, []); // run once on mount

  const {
    data: schemes = [],
    isLoading: schemesLoading,
    isError: schemesError,
    isFetching: schemesFetching,
    refetch: refetchSchemes,
  } = useQuery({
    queryKey: ["schemes"],
    queryFn: () => fetchSchemes(),
    staleTime: 2 * 60 * 1000,
  });

  const { data: apps = [], isLoading: appsLoading } = useQuery({
    queryKey: ["applications", sessionId],
    queryFn: () => fetchApplications(sessionId),
    enabled: !!sessionId,
    staleTime: 60 * 1000,
  });

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantScheme, setAssistantScheme] = useState<SerializedScheme | null>(null);
  const [assistantInitialQuery, setAssistantInitialQuery] = useState("");

  const onAskSaathi = (s: SerializedScheme, q?: string) => {
    setAssistantScheme(s);
    setAssistantInitialQuery(q || "");
    setAssistantOpen(true);
  };

  // Browse filters driven by the intent chooser.
  const [browseCategory, setBrowseCategory] = useState("all");
  const [browseQ, setBrowseQ] = useState("");
  const [browseLiveActive, setBrowseLiveActive] = useState(false);

  const scrollTo = (id: string) => scrollToId(id);

  const onPickIntent = (f: IntentFilter) => {
    setBrowseCategory(f.category);
    setBrowseQ(f.q);
    trackEvent("intent_picked", { category: f.category });
    scrollTo("scheme-list");
  };

  const today = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div id="top" className="flex min-h-screen flex-col bg-background">
      <Header />

      <main id="main-content" className="flex-1">
        {/* Could-not-load banner — schemes power most of the page, so a silent
            failure would make the whole portal look empty. Give a clear retry. */}
        {schemesError && (
          <div role="alert" className="mx-auto w-full max-w-5xl px-4 pt-4">
            <div className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
                <p className="text-foreground">
                  {t(
                    "We couldn't load the schemes right now. Please check your internet connection and try again.",
                    "हम अभी योजनाएँ लोड नहीं कर सके। कृपया अपना इंटरनेट कनेक्शन जाँचें और पुनः प्रयास करें।",
                    lang
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetchSchemes()}
                disabled={schemesFetching}
                className="gov-btn inline-flex shrink-0 items-center justify-center gap-1.5 bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                <RefreshCw className={"h-4 w-4" + (schemesFetching ? " animate-spin" : "")} aria-hidden />
                {schemesFetching
                  ? t("Retrying…", "पुनः प्रयास जारी…", lang)
                  : t("Try again", "पुनः प्रयास करें", lang)}
              </button>
            </div>
          </div>
        )}

        {/* Friendly hero — plain language, search up top */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto w-full max-w-5xl px-4 py-8 text-center sm:py-10">
            <h2 className="mx-auto max-w-2xl font-serif text-2xl font-bold leading-tight text-foreground sm:text-3xl">
              {t(
                "Government help you may be eligible for — found for you, in plain language.",
                "सरकारी सहायता जिसके लिए आप पात्र हो सकते हैं — आपके लिए, सरल भाषा में।",
                lang
              )}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t(
                "Free. No login needed. Scholarships, welfare schemes and jobs from official Government of India sources.",
                "नि:शुल्क। लॉगिन ज़रूरी नहीं। भारत सरकार के आधिकारिक स्रोतों से छात्रवृत्ति, कल्याण योजनाएँ और नौकरियाँ।",
                lang
              )}
            </p>
            {lang !== "en" && lang !== "hi" && (
              <p className="mt-1 text-xs text-muted-foreground">
                {tl({ ta: "இந்த தளம் ஆங்கிலம் மற்றும் இந்தியில் கிடைக்கிறது. மேலும் மொழிகள் விரைவில்.", te: "ఈ పోర్టల్ ఇంగ్లీష్ మరియు హిందీలో అందుబాటులో ఉంది. మరిన్ని భాషలు త్వరలో.", bn: "এই পোর্টালটি ইংরেজি ও হিন্দিতে পাওয়া যায়। আরও ভাষা শীঘ্রই।", mr: "हा पोर्टल इंग्रजी आणि हिंदीत उपलब्ध आहे. अधिक भाषा लवकरच.", en: "" }, lang)}
              </p>
            )}
            <div className="mx-auto mt-4 max-w-2xl text-left">
              <HeroLiveSearch />
            </div>
          </div>
        </section>

        {/* What do you need help with? */}
        <IntentChooser onPick={onPickIntent} onStartWizard={() => scrollTo("eligibility")} />

        {/* 5-question guided assessment (explainable cards) */}
        <WidgetErrorBoundary label="eligibility-wizard">
          <EligibilityWizard
            schemes={schemes}
            loading={schemesLoading}
            onOpen={onAskSaathi}
          />
        </WidgetErrorBoundary>

        {/* Help for the whole family */}
        <WidgetErrorBoundary label="family-mode">
          <FamilyMode schemes={schemes} />
        </WidgetErrorBoundary>

        {/* Upcoming deadlines + latest official updates — two-column panels */}
        <section id="deadlines" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-6">
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <UpcomingDeadlines schemes={schemes} loading={schemesLoading} />
            <WidgetErrorBoundary label="news-feed">
              <NewsFeed />
            </WidgetErrorBoundary>
          </div>
        </section>

        {/* Browse all — friendly card grid */}
        <SchemeResults
          schemes={schemes}
          loading={schemesLoading}
          onAsk={onAskSaathi}
          category={browseCategory}
          onCategoryChange={setBrowseCategory}
          q={browseQ}
          onQueryChange={setBrowseQ}
          liveActive={browseLiveActive}
          onLiveActiveChange={setBrowseLiveActive}
        />

        {/* Jobs open right now */}
        <WidgetErrorBoundary label="job-board">
          <JobBoard />
        </WidgetErrorBoundary>

        {/* My Applications */}
        <MyApplications
          applications={apps}
          loading={appsLoading}
          schemes={schemes}
          onReopen={onAskSaathi as unknown as (s: SerializedScheme) => void}
        />

        {/* Saved for later */}
        <SavedSchemes schemes={schemes} onAsk={onAskSaathi} />

        {/* Document readiness check */}
        <WidgetErrorBoundary label="document-readiness">
          <DocumentReadiness schemes={schemes} />
        </WidgetErrorBoundary>

        {/* Document vault */}
        <WidgetErrorBoundary label="document-vault">
          <DocumentVault />
        </WidgetErrorBoundary>

        {/* Live web search */}
        <SearchPanel />
      </main>

      {/* Footer — sticky to bottom; navy institutional footer */}
      <footer id="footer" className="mt-auto">
        <div className="gov-footer">
          <div className="mx-auto w-full max-w-6xl px-4 py-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <AshokaChakra size={36} className="text-primary-foreground" />
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-primary-foreground/70">
                      {t("Government of India", "भारत सरकार", lang)}
                    </p>
                    <p className="font-serif text-base font-bold text-primary-foreground">
                      {t("SevaSaathi Portal", "सेवासाथी पोर्टल", lang)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-primary-foreground/75">
                  {t(
                    "An official citizen-service portal consolidating scholarships, welfare schemes and employment-support programmes.",
                    "छात्रवृत्ति, कल्याण योजना एवं रोज़गार-सहायता कार्यक्रमों को एकत्रित करने वाला आधिकारिक नागरिक-सेवा पोर्टल।",
                    lang
                  )}
                </p>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-primary-foreground">
                  {t("Quick Links", "त्वरित लिंक", lang)}
                </p>
                <ul className="space-y-1 text-sm">
                  <li><a href="#eligibility" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("Find a Scheme", "योजना खोजें", lang)}</a></li>
                  <li><a href="#scheme-list" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("All Schemes", "सभी योजनाएँ", lang)}</a></li>
                  <li><a href="#my-applications" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("My Applications", "मेरे आवेदन", lang)}</a></li>
                  <li><a href="#document-vault" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("Document Vault", "दस्तावेज़ वॉल्ट", lang)}</a></li>
                  <li><a href="#deadlines" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("Upcoming Deadlines", "आगामी तिथियाँ", lang)}</a></li>
                  <li><Link href="/caseworker" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("Caseworker / NGO Login", "केसवर्कर / एनजीओ लॉगिन", lang)}</Link></li>
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-primary-foreground">
                  {t("Related Portals", "संबंधित पोर्टल", lang)}
                </p>
                <ul className="space-y-1 text-sm">
                  <li><a href="https://www.myscheme.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">myScheme.gov.in</a></li>
                  <li><a href="https://eshram.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">e-SHRAM</a></li>
                  <li><a href="https://www.umang.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">UMANG</a></li>
                  <li><a href="https://www.ncsc.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("National Career Service", "राष्ट्रीय करियर सेवा", lang)}</a></li>
                </ul>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-2 border-t border-primary-foreground/20 pt-4 text-[11px] text-primary-foreground/70 sm:grid-cols-3">
              <span>{t("Last reviewed", "अंतिम समीक्षा", lang)}: {today}</span>
              <span className="hidden sm:inline">{t("Works on all modern browsers and basic Android phones", "सभी आधुनिक ब्राउज़र और साधारण एंड्रॉयड फ़ोन पर काम करता है", lang)}</span>
              <span className="hidden sm:inline">{t("Optimised for mobile and low-bandwidth networks", "मोबाइल और कम-बैंडविड्थ नेटवर्क के लिए अनुकूलित", lang)}</span>
            </div>
          </div>
        </div>

        {/* Copyright bar */}
        <div className="bg-foreground text-background">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2.5 text-center text-xs">
            <span>{t("© 2026 Government of India.", "© 2026 भारत सरकार।", lang)}</span>
            <span aria-hidden>|</span>
            <Link href="/terms" className="underline-offset-2 hover:underline">{t("Terms of Use", "उपयोग की शर्तें", lang)}</Link>
            <span aria-hidden>|</span>
            <Link href="/privacy" className="underline-offset-2 hover:underline">{t("Privacy Notice", "गोपनीयता सूचना", lang)}</Link>
            <span aria-hidden>|</span>
            <Link href="/help" className="underline-offset-2 hover:underline">{t("Help & Safety", "सहायता एवं सुरक्षा", lang)}</Link>
            <span aria-hidden>|</span>
            <Link href="/accessibility" className="underline-offset-2 hover:underline">{t("Accessibility", "पहुँच", lang)}</Link>
            <span aria-hidden>|</span>
            <a href="/sitemap.xml" className="underline-offset-2 hover:underline">{t("Sitemap", "साइटमैप", lang)}</a>
          </div>
        </div>

        </footer>

      {/* Floating assistant (Help Desk) */}
      <AssistantWidget
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        contextScheme={assistantScheme}
        initialQuery={assistantInitialQuery}
        onClearInitialQuery={() => setAssistantInitialQuery("")}
      />

      {/* Privacy notice */}
      <PrivacyNotice />

      {/* PWA install banner */}
      <InstallPrompt />
    </div>
  );
}
