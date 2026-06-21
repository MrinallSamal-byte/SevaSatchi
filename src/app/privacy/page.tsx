"use client";

import { Header } from "@/components/sevasaathi/header";
import { DataRights } from "@/components/sevasaathi/data-rights";
import { useSeva, t, type Lang } from "@/lib/store";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-serif text-lg font-bold text-foreground">{title}</h2>
      <div className="mt-1 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
          {tt("Privacy Notice", "गोपनीयता सूचना")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tt(
            "This notice explains, in plain language, what information SevaSaathi keeps and your rights under the Digital Personal Data Protection Act, 2023 (DPDP).",
            "यह सूचना सरल भाषा में बताती है कि सेवासाथी कौन-सी जानकारी रखता है और डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDP) के तहत आपके अधिकार क्या हैं।"
          )}
        </p>

        <Section title={tt("What we keep", "हम क्या रखते हैं")}>
          <p>{tt(
            "Your progress (which schemes you opened and the steps you ticked) is stored against an anonymous device ID. If you choose to sign in with your mobile number, your applications are linked to that number. Documents you upload to the vault are encrypted before storage.",
            "आपकी प्रगति (आपने कौन-सी योजनाएँ खोलीं और कौन-से चरण पूरे किए) एक गुमनाम डिवाइस आईडी के साथ रखी जाती है। यदि आप मोबाइल नंबर से साइन इन करते हैं, तो आपके आवेदन उस नंबर से जुड़ जाते हैं। वॉल्ट में अपलोड किए दस्तावेज़ भंडारण से पहले एन्क्रिप्ट किए जाते हैं।"
          )}</p>
        </Section>

        <Section title={tt("We never ask for full Aadhaar", "हम कभी पूरा आधार नहीं माँगते")}>
          <p>{tt(
            "SevaSaathi never asks for your full Aadhaar number, full bank account number, OTP or password. Only enter such details on the official government portal itself.",
            "सेवासाथी कभी आपका पूरा आधार नंबर, पूरा बैंक खाता नंबर, OTP या पासवर्ड नहीं माँगता। ऐसी जानकारी केवल आधिकारिक सरकारी पोर्टल पर ही दर्ज करें।"
          )}</p>
        </Section>

        <Section title={tt("How it is protected", "यह कैसे सुरक्षित है")}>
          <p>{tt(
            "Uploaded documents are encrypted at rest (AES-256). Analytics are cookieless and never store personal identifiers. Traffic is served over HTTPS with strict security headers.",
            "अपलोड किए दस्तावेज़ भंडारण में एन्क्रिप्टेड (AES-256) होते हैं। विश्लेषण कुकी-रहित है और व्यक्तिगत पहचान कभी नहीं रखता। ट्रैफ़िक HTTPS पर सख्त सुरक्षा हेडर के साथ दिया जाता है।"
          )}</p>
        </Section>

        <Section title={tt("Children's data", "बच्चों का डेटा")}>
          <p>{tt(
            "For applicants under 18, a parent or guardian's consent is required. We collect only the minimum needed to match a scholarship or scheme.",
            "18 वर्ष से कम आयु के आवेदकों के लिए माता-पिता या अभिभावक की सहमति आवश्यक है। हम केवल छात्रवृत्ति या योजना मिलान के लिए न्यूनतम आवश्यक जानकारी लेते हैं।"
          )}</p>
        </Section>

        <Section title={tt("Your rights", "आपके अधिकार")}>
          <p>{tt(
            "You can see a copy of your data or delete it at any time, from this device, using the controls below. No account needed.",
            "आप नीचे दिए नियंत्रणों से, इसी डिवाइस से, किसी भी समय अपने डेटा की प्रति देख सकते हैं या उसे मिटा सकते हैं। किसी खाते की आवश्यकता नहीं।"
          )}</p>
          <DataRights />
        </Section>

        <Section title={tt("Grievance Officer", "शिकायत अधिकारी")}>
          <p>{tt(
            "For any data-protection concern, write to the Grievance Officer at grievance@sevasaathi.gov.in. We aim to respond within 7 working days.",
            "किसी भी डेटा-संरक्षण चिंता के लिए शिकायत अधिकारी को grievance@sevasaathi.gov.in पर लिखें। हम 7 कार्यदिवसों में उत्तर देने का प्रयास करते हैं।"
          )}</p>
        </Section>
      </main>
    </div>
  );
}
