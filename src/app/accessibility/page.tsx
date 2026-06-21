"use client";

import { Header } from "@/components/sevasaathi/header";
import { useSeva, t, type Lang } from "@/lib/store";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-serif text-lg font-bold text-foreground">{title}</h2>
      <div className="mt-1 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function AccessibilityPage() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
          {tt("Accessibility Statement", "पहुँच कथन")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tt(
            "SevaSaathi is built to be usable by everyone, including people with low literacy, low-end phones, and slow networks.",
            "सेवासाथी को सभी के लिए उपयोगी बनाया गया है, जिसमें कम साक्षरता, साधारण फ़ोन और धीमी नेटवर्क वाले लोग शामिल हैं।"
          )}
        </p>

        <Section title={tt("What we provide", "हम क्या देते हैं")}>
          <ul className="list-inside list-disc space-y-1">
            <li>{tt("Adjustable text size (A- / A / A+) and a high-contrast mode in the top bar.", "ऊपरी पट्टी में समायोज्य टेक्स्ट आकार (A- / A / A+) और उच्च-कंट्रास्ट मोड।")}</li>
            <li>{tt("Plain-language content in English and Hindi, with large touch targets.", "सरल भाषा में अंग्रेज़ी व हिंदी सामग्री, बड़े टैप क्षेत्रों के साथ।")}</li>
            <li>{tt("Keyboard navigation, a skip-to-content link, and screen-reader labels.", "कीबोर्ड नेविगेशन, स्किप-टू-कंटेंट लिंक और स्क्रीन-रीडर लेबल।")}</li>
            <li>{tt("Works offline after install and on slow 2G connections.", "इंस्टॉल के बाद ऑफ़लाइन और धीमी 2G कनेक्शन पर भी काम करता है।")}</li>
          </ul>
        </Section>

        <Section title={tt("Standards", "मानक")}>
          <p>{tt(
            "We aim to follow WCAG 2.1 AA and the Guidelines for Indian Government Websites (GIGW).",
            "हम WCAG 2.1 AA और भारतीय सरकारी वेबसाइटों के दिशानिर्देश (GIGW) का पालन करने का लक्ष्य रखते हैं।"
          )}</p>
        </Section>

        <Section title={tt("Tell us", "हमें बताएँ")}>
          <p>{tt(
            "If something is hard to use, please tell us on the Help & Safety page so we can fix it.",
            "यदि कुछ उपयोग करना कठिन है, तो कृपया सहायता एवं सुरक्षा पृष्ठ पर बताएँ ताकि हम उसे ठीक कर सकें।"
          )}</p>
        </Section>
      </main>
    </div>
  );
}
