"use client";

import { ShieldAlert, Phone, ExternalLink } from "lucide-react";
import { Header } from "@/components/sevasaathi/header";
import { FeedbackForm } from "@/components/sevasaathi/feedback-form";
import { useSeva, t, type Lang } from "@/lib/store";

const HELPLINES = [
  { name: "e-SHRAM (Unorganised Workers)", number: "14434" },
  { name: "Ayushman Bharat PM-JAY", number: "14555" },
  { name: "UMANG (All services)", number: "1800-11-5246" },
  { name: "National Scholarship Portal", number: "0120-6619540" },
  { name: "PM Kisan", number: "155261" },
  { name: "Women Helpline", number: "181" },
  { name: "Cyber-fraud / Financial fraud", number: "1930" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="font-serif text-lg font-bold text-foreground">{title}</h2>
      <div className="mt-1 space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function HelpPage() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);

  const FAQ: { q: [string, string]; a: [string, string] }[] = [
    {
      q: ["Is SevaSaathi free?", "क्या सेवासाथी निःशुल्क है?"],
      a: ["Yes. SevaSaathi is free and government schemes do not charge an application fee.", "हाँ। सेवासाथी निःशुल्क है और सरकारी योजनाएँ आवेदन शुल्क नहीं लेतीं।"],
    },
    {
      q: ["Do I need to log in?", "क्या मुझे लॉगिन करना होगा?"],
      a: ["No. You can find schemes and track progress without any login. Sign-in with your mobile is optional.", "नहीं। आप बिना लॉगिन के योजनाएँ खोज सकते और प्रगति ट्रैक कर सकते हैं। मोबाइल से साइन-इन वैकल्पिक है।"],
    },
    {
      q: ["How do I actually apply?", "वास्तव में आवेदन कैसे करूँ?"],
      a: ["Open a scheme and use 'View & Apply' — it guides you to the official portal where you submit your application.", "कोई योजना खोलें और 'देखें व आवेदन करें' का उपयोग करें — यह आपको आधिकारिक पोर्टल तक ले जाता है जहाँ आप आवेदन जमा करते हैं।"],
    },
    {
      q: ["Is my data safe?", "क्या मेरा डेटा सुरक्षित है?"],
      a: ["Your progress stays on this device and uploaded documents are encrypted. You can download or delete your data anytime from the Privacy page.", "आपकी प्रगति इसी डिवाइस पर रहती है और अपलोड दस्तावेज़ एन्क्रिप्टेड होते हैं। आप गोपनीयता पृष्ठ से कभी भी अपना डेटा डाउनलोड या मिटा सकते हैं।"],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
          {tt("Help & Safety", "सहायता एवं सुरक्षा")}
        </h1>

        {/* Safety tips */}
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden />
            {tt("Stay safe", "सुरक्षित रहें")}
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-foreground">
            <li>{tt("Never pay anyone to 'get you approved'. It is free.", "'मंज़ूरी दिलाने' के लिए किसी को भुगतान न करें। यह निःशुल्क है।")}</li>
            <li>{tt("Never share your full Aadhaar number, OTP, or bank password.", "अपना पूरा आधार नंबर, OTP या बैंक पासवर्ड कभी साझा न करें।")}</li>
            <li>{tt("Always confirm details on the official government portal.", "विवरण हमेशा आधिकारिक सरकारी पोर्टल पर पुष्टि करें।")}</li>
          </ul>
        </div>

        <Section title={tt("Frequently asked questions", "अक्सर पूछे जाने वाले प्रश्न")}>
          <dl className="space-y-3">
            {FAQ.map((f, i) => (
              <div key={i}>
                <dt className="font-semibold text-foreground">{tt(f.q[0], f.q[1])}</dt>
                <dd className="mt-0.5">{tt(f.a[0], f.a[1])}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title={tt("Official helplines", "आधिकारिक हेल्पलाइन")}>
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {HELPLINES.map((h) => (
              <li key={h.number} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="text-sm text-foreground">{h.name}</span>
                <a href={`tel:${h.number}`} className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
                  <Phone className="h-3.5 w-3.5" aria-hidden />
                  {h.number}
                </a>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={tt("Find a help centre near you", "अपने पास सहायता केंद्र खोजें")}>
          <p>
            {tt("Visit a Common Service Centre (CSC) for in-person help with applications and documents.", "आवेदन व दस्तावेज़ों में आमने-सामने सहायता के लिए नज़दीकी जन सेवा केंद्र (CSC) जाएँ।")}{" "}
            <a href="https://locator.csccloud.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              {tt("Find a CSC", "CSC खोजें")} <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </p>
        </Section>

        <Section title={tt("Send feedback or report an issue", "प्रतिक्रिया भेजें या समस्या बताएँ")}>
          <FeedbackForm />
        </Section>
      </main>
    </div>
  );
}
