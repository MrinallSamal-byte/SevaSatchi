"use client";

import { useState } from "react";
import { Send, Loader2, CheckCircle2 } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";

const KINDS = [
  { id: "general", en: "General feedback", hi: "सामान्य प्रतिक्रिया" },
  { id: "outdated_scheme", en: "Report outdated information", hi: "पुरानी जानकारी की सूचना दें" },
  { id: "suggestion", en: "Suggestion", hi: "सुझाव" },
  { id: "bug", en: "Something is broken", hi: "कुछ काम नहीं कर रहा" },
];

/** Grievance / feedback / report-outdated form. */
export function FeedbackForm({ schemeId }: { schemeId?: string }) {
  const { lang, sessionId } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [kind, setKind] = useState("general");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (message.trim().length < 3) return;
    setBusy(true);
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, kind, schemeId, message, contact }),
      });
      const d = await r.json();
      if (d.success) setDone(true);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm font-semibold text-primary">
        <CheckCircle2 className="mr-1 inline h-4 w-4" aria-hidden />
        {tt("Thank you. Your feedback has been recorded.", "धन्यवाद। आपकी प्रतिक्रिया दर्ज कर ली गई है।")}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="h-11 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
          aria-label={tt("Feedback type", "प्रतिक्रिया प्रकार")}
        >
          {KINDS.map((k) => (
            <option key={k.id} value={k.id}>{tt(k.en, k.hi)}</option>
          ))}
        </select>
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder={tt("Phone/email (optional)", "फ़ोन/ईमेल (वैकल्पिक)")}
          className="h-11 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
          aria-label={tt("Contact (optional)", "संपर्क (वैकल्पिक)")}
        />
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        placeholder={tt("Tell us what happened or what could be better…", "बताएँ क्या हुआ या क्या बेहतर हो सकता है…")}
        className="mt-2 w-full rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary"
        aria-label={tt("Your message", "आपका संदेश")}
      />
      <button
        type="button"
        onClick={submit}
        disabled={busy || message.trim().length < 3}
        className="mt-2 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        {tt("Submit", "जमा करें")}
      </button>
    </div>
  );
}
