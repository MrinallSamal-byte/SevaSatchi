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

export default function TermsPage() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
          {tt("Terms of Use", "उपयोग की शर्तें")}
        </h1>

        <Section title={tt("What SevaSaathi is", "सेवासाथी क्या है")}>
          <p>{tt(
            "SevaSaathi helps you discover government scholarships, welfare schemes and jobs and guides you to the official portal to apply. It is an information and guidance service.",
            "सेवासाथी आपको सरकारी छात्रवृत्ति, कल्याण योजनाएँ और नौकरियाँ खोजने में मदद करता है और आवेदन के लिए आधिकारिक पोर्टल तक मार्गदर्शन देता है। यह एक सूचना व मार्गदर्शन सेवा है।"
          )}</p>
        </Section>

        <Section title={tt("Not a guarantee of eligibility", "पात्रता की गारंटी नहीं")}>
          <p>{tt(
            "Matches and eligibility hints are indicative only. Final eligibility, benefits and deadlines are decided solely by the concerned ministry or portal after verification of your documents. Always confirm details on the official portal before applying.",
            "मिलान व पात्रता संकेत केवल सांकेतिक हैं। अंतिम पात्रता, लाभ और तिथियाँ केवल संबंधित मंत्रालय या पोर्टल द्वारा आपके दस्तावेज़ों के सत्यापन के बाद तय की जाती हैं। आवेदन से पहले विवरण आधिकारिक पोर्टल पर अवश्य पुष्टि करें।"
          )}</p>
        </Section>

        <Section title={tt("It is free — never pay anyone", "यह निःशुल्क है — किसी को भुगतान न करें")}>
          <p>{tt(
            "Using SevaSaathi is free, and government schemes do not charge an application fee. Never pay anyone who claims they can 'get you approved'.",
            "सेवासाथी का उपयोग निःशुल्क है, और सरकारी योजनाएँ आवेदन शुल्क नहीं लेतीं। ऐसे किसी व्यक्ति को भुगतान न करें जो 'मंज़ूरी दिलाने' का दावा करता है।"
          )}</p>
        </Section>

        <Section title={tt("Acceptable use", "स्वीकार्य उपयोग")}>
          <p>{tt(
            "Use the portal only for lawful purposes. Do not attempt to disrupt the service, scrape it abusively, or submit false information.",
            "पोर्टल का उपयोग केवल वैध उद्देश्यों के लिए करें। सेवा को बाधित करने, अनुचित रूप से स्क्रैप करने, या झूठी जानकारी देने का प्रयास न करें।"
          )}</p>
        </Section>

        <Section title={tt("Limitation of liability", "दायित्व की सीमा")}>
          <p>{tt(
            "Information is provided on a best-effort basis from official sources. SevaSaathi is not liable for decisions taken by any ministry or for losses arising from reliance on indicative information.",
            "जानकारी आधिकारिक स्रोतों से सर्वोत्तम-प्रयास के आधार पर दी जाती है। किसी मंत्रालय द्वारा लिए निर्णयों या सांकेतिक जानकारी पर निर्भरता से हुई हानि के लिए सेवासाथी उत्तरदायी नहीं है।"
          )}</p>
        </Section>

        <Section title={tt("Governing law", "लागू कानून")}>
          <p>{tt(
            "These terms are governed by the laws of India.",
            "ये शर्तें भारत के कानूनों द्वारा शासित हैं।"
          )}</p>
        </Section>
      </main>
    </div>
  );
}
