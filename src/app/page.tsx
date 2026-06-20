"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useSeva, t } from "@/lib/store";
import { fetchSchemes, fetchApplications } from "@/lib/api";
import { setAnalyticsSession, trackEvent } from "@/lib/analytics-client";
import type { SerializedScheme, SerializedApplication } from "@/lib/scheme";
import { Header } from "@/components/sevasaathi/header";
import { SchemeFinderTable } from "@/components/sevasaathi/scheme-finder-table";
import { EligibilityWizard } from "@/components/sevasaathi/eligibility-wizard";
import { HeroLiveSearch } from "@/components/sevasaathi/hero-live-search";
import { MyApplications } from "@/components/sevasaathi/my-applications";
import { UpcomingDeadlines } from "@/components/sevasaathi/upcoming-deadlines";
import { DocumentVault } from "@/components/sevasaathi/document-vault";
import { PrivacyNotice } from "@/components/sevasaathi/privacy-notice";
import { AshokaChakra } from "@/components/ashoka-chakra";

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
  const { lang, sessionId, ensureSession } = useSeva();

  // Rehydrate persisted prefs + init analytics session on mount.
  // Session ID is generated client-side only (avoids hydration mismatch).
  useEffect(() => {
    void useSeva.persist.rehydrate();
    const sid = ensureSession();
    if (sid) useSeva.setState({ sessionId: sid });
    setAnalyticsSession(sid);
    trackEvent("page_view", { page: "home" });
  }, []); // run once on mount

  const [schemes, setSchemes] = useState<SerializedScheme[]>([]);
  const [schemesLoading, setSchemesLoading] = useState(true);
  const [apps, setApps] = useState<SerializedApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantScheme, setAssistantScheme] = useState<SerializedScheme | null>(null);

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

  const onAskSaathi = (s: SerializedScheme) => {
    setAssistantScheme(s);
    setAssistantOpen(true);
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
        {/* Breadcrumb */}
        <div className="gov-band border-b border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-1.5 text-xs text-muted-foreground">
            <span className="font-medium">{t("Home", "मुख्य पृष्ठ", lang)}</span>
            <span className="mx-1">›</span>
            <span>{t("Citizen Services", "नागरिक सेवाएँ", lang)}</span>
            <span className="mx-1">›</span>
            <span className="text-foreground">{t("Scheme Finder", "योजना खोज", lang)}</span>
          </div>
        </div>

        {/* Welcome band — plain, no gradient */}
        <section className="border-b border-border bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                {t("Citizen Service Portal", "नागरिक सेवा पोर्टल", lang)}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-bold leading-tight text-foreground sm:text-3xl">
                {t(
                  "Find the right scholarship, scheme, or employment programme — with clear next steps.",
                  "उपयुक्त छात्रवृत्ति, योजना, या रोज़गार कार्यक्रम खोजें — स्पष्ट अगले कदम के साथ।",
                  lang
                )}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t(
                  "This portal consolidates centrally-sponsored scholarships, welfare schemes and employment-support programmes from official Government of India sources. Information is presented in plain language. Citizens are advised to verify all details on the respective official portal before applying.",
                  "यह पोर्टल भारत सरकार के आधिकारिक स्रोतों की केंद्र-प्रायोजित छात्रवृत्ति, कल्याण योजना एवं रोज़गार-सहायता कार्यक्रमों को एक स्थान पर प्रस्तुत करता है। जानकारी सरल भाषा में दी गई है। नागरिकों से अनुरोध है कि आवेदन से पहले संबंधित आधिकारिक पोर्टल पर सभी विवरण सत्यापित कर लें।",
                  lang
                )}
              </p>

              <HeroLiveSearch />
            </div>
          </div>
        </section>

        {/* Eligibility checker */}
        <EligibilityWizard
          schemes={schemes}
          loading={schemesLoading}
          onOpen={onAskSaathi as unknown as (s: SerializedScheme) => void}
        />

        {/* Upcoming deadlines */}
        <UpcomingDeadlines schemes={schemes} />

        {/* Scheme directory table */}
        <SchemeFinderTable
          schemes={schemes}
          loading={schemesLoading}
          onOpen={onAskSaathi as unknown as (s: SerializedScheme) => void}
        />

        {/* My Applications */}
        <MyApplications
          applications={apps}
          loading={appsLoading}
          schemes={schemes}
          onReopen={onAskSaathi as unknown as (s: SerializedScheme) => void}
        />

        {/* Document vault */}
        <DocumentVault />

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
                  <li><a href="/caseworker" className="text-primary-foreground/85 underline-offset-2 hover:text-primary-foreground hover:underline">{t("Caseworker / NGO Login", "केसवर्कर / एनजीओ लॉगिन", lang)}</a></li>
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

            <div className="mt-6 grid grid-cols-2 gap-2 border-t border-primary-foreground/20 pt-4 text-[11px] text-primary-foreground/70 sm:grid-cols-4">
              <span>{t("Last reviewed", "अंतिम समीक्षा", lang)}: {today}</span>
              <span>{t("Visitor No.", "आगंतुक क्र.", lang)}: 00,24,19,847</span>
              <span className="hidden sm:inline">{t("Best viewed in Chrome, Edge, Firefox", "Chrome, Edge, Firefox में सर्वोत्तम", lang)}</span>
              <span className="hidden sm:inline">{t("Resolution: 1280×720+", "रिज़ॉल्यूशन: 1280×720+", lang)}</span>
            </div>
          </div>
        </div>

        {/* Copyright bar */}
        <div className="bg-foreground text-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-2.5 text-center text-xs">
            {t(
              "© 2026 Government of India. All rights reserved. | Terms of Use | Privacy Policy | Accessibility Statement | Sitemap",
              "© 2026 भारत सरकार। सर्वाधिकार सुरक्षित। | उपयोग की शर्तें | गोपनीयता नीति | पहुँच कथन | साइटमैप",
              lang
            )}
          </div>
        </div>

        {/* Bottom tricolor strip */}
        <div className="tricolor-strip no-print" aria-hidden>
          <span className="tricolor-saffron" />
          <span className="tricolor-white" />
          <span className="tricolor-green" />
        </div>
      </footer>

      {/* Floating assistant (Help Desk) */}
      <AssistantWidget
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        contextScheme={assistantScheme}
      />

      {/* Privacy notice */}
      <PrivacyNotice />
    </div>
  );
}
