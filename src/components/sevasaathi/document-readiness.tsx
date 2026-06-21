"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, CheckCircle2, Circle } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";

type VaultDoc = { docType: string; label: string };

const SYNONYMS: Record<string, string[]> = {
  caste_certificate: ["caste"],
  income_certificate: ["income"],
  aadhaar: ["aadhaar", "aadhar"],
  bank_passbook: ["bank", "passbook", "account"],
  mark_sheet: ["mark", "marksheet", "result"],
  photo: ["photo", "photograph"],
  bonafide: ["bonafide", "bona fide", "institute"],
};

function hasDoc(required: string, vault: VaultDoc[]): boolean {
  const req = required.toLowerCase();
  return vault.some((v) => {
    const syns = SYNONYMS[v.docType] ?? [v.docType.replace(/_/g, " ")];
    if (syns.some((s) => req.includes(s))) return true;
    const labelWords = v.label.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    return labelWords.some((w) => req.includes(w));
  });
}

/**
 * Document readiness score — for a chosen scheme, shows which required
 * documents the citizen already has in their vault and which are missing, with
 * a simple readiness percentage so they know if they can apply now.
 */
export function DocumentReadiness({ schemes }: { schemes: SerializedScheme[] }) {
  const { lang, sessionId } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [slug, setSlug] = useState("");
  const [vault, setVault] = useState<VaultDoc[]>([]);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    (async () => {
      try {
        const r = await fetch(`/api/documents?sessionId=${encodeURIComponent(sessionId)}`);
        const d = await r.json();
        if (active) setVault((d.documents ?? []).map((x: VaultDoc) => ({ docType: x.docType, label: x.label })));
      } catch {
        /* empty */
      }
    })();
    return () => {
      active = false;
    };
  }, [sessionId]);

  const scheme = useMemo(() => schemes.find((s) => s.slug === slug) ?? schemes[0], [schemes, slug]);

  if (schemes.length === 0) return null;

  const required = scheme?.documents ?? [];
  const checks = required.map((d) => ({ doc: d, have: hasDoc(d, vault) }));
  const haveCount = checks.filter((c) => c.have).length;
  const pct = required.length ? Math.round((haveCount / required.length) * 100) : 0;

  return (
    <section id="readiness" className="mx-auto w-full max-w-3xl scroll-mt-32 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="mb-2 flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-primary" aria-hidden />
          <h2 className="font-serif text-xl font-bold text-foreground">
            {tt("Are your documents ready?", "क्या आपके दस्तावेज़ तैयार हैं?")}
          </h2>
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          {tt(
            "Pick a scheme to see which documents you already have and which to arrange.",
            "देखने के लिए कोई योजना चुनें कि आपके पास कौन-से दस्तावेज़ हैं और कौन-से जुटाने हैं।"
          )}
        </p>

        <select
          value={scheme?.slug ?? ""}
          onChange={(e) => setSlug(e.target.value)}
          className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
          aria-label={tt("Choose a scheme", "योजना चुनें")}
        >
          {schemes.map((s) => (
            <option key={s.id} value={s.slug}>
              {lang === "hi" && s.titleHi ? s.titleHi : s.title}
            </option>
          ))}
        </select>

        {/* Readiness bar */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-semibold text-foreground">
              {tt("Readiness", "तैयारी")}: {pct}%
            </span>
            <span className="text-muted-foreground">
              {tt(`${haveCount} of ${required.length} ready`, `${required.length} में से ${haveCount} तैयार`)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={pct >= 100 ? "h-full bg-primary" : pct >= 50 ? "h-full bg-accent" : "h-full bg-destructive"}
              style={{ width: `${pct}%` }}
            />
          </div>
          {pct < 100 && vault.length === 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              {tt("Add documents in the vault below to track this automatically.", "इसे स्वतः ट्रैक करने के लिए नीचे वॉल्ट में दस्तावेज़ जोड़ें।")}
            </p>
          )}
        </div>

        {/* Checklist */}
        <ul className="mt-3 space-y-1.5">
          {checks.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              {c.have ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span className={c.have ? "text-foreground" : "text-muted-foreground"}>{c.doc}</span>
            </li>
          ))}
        </ul>

        {pct >= 100 ? (
          <p className="mt-3 rounded-lg bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
            {tt("You appear ready to apply. Verify on the official portal.", "आप आवेदन के लिए तैयार दिखते हैं। आधिकारिक पोर्टल पर पुष्टि करें।")}
          </p>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">
            {tt(
              "Missing documents are usually obtained from your Tehsil/Block office, school, bank, or the official portal.",
              "अनुपलब्ध दस्तावेज़ आमतौर पर तहसील/ब्लॉक कार्यालय, विद्यालय, बैंक या आधिकारिक पोर्टल से मिलते हैं।"
            )}
          </p>
        )}
      </div>
    </section>
  );
}
