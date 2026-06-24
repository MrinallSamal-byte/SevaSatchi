"use client";

import { useState } from "react";
import { Users, Plus, Trash2, ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { rankSchemes, type MatchProfile } from "@/lib/match";

type Member = MatchProfile & { id: string; name: string };

const ROLE_OPTS: [string, string, string][] = [
  ["student", "Student", "छात्र"],
  ["worker", "Worker / Artisan", "मज़दूर / कारीगर"],
  ["women", "Woman / Girl", "महिला / बालिका"],
  ["senior", "Senior (60+)", "वरिष्ठ (60+)"],
  ["other", "Other", "अन्य"],
];
const AGE_OPTS: [string, string][] = [["0-17", "Under 18"], ["18-45", "18–45"], ["46-59", "46–59"], ["60+", "60+"]];
const EDU_OPTS: [string, string][] = [["primary", "Up to Class 5"], ["class8", "Class 6–8"], ["class10", "Class 9–10"], ["class12", "Class 11–12"], ["graduate", "College+"]];
const CAT_OPTS = ["SC", "ST", "OBC", "EWS", "General"];
const INC_OPTS: [number, string][] = [[1, "≤ ₹1L"], [2.5, "₹1–2.5L"], [8, "₹2.5–8L"], [100, "> ₹8L"]];

/**
 * Family Support Mode — add each household member once and see the schemes,
 * scholarships and jobs that fit them, all in one place. From the original's
 * flagship "one intake → linked recommendations" idea.
 */
export function FamilyMode({ schemes }: { schemes: SerializedScheme[] }) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [open, setOpen] = useState(false);
  // Persisted in the Zustand store so a household survives a page reload.
  const members = useSeva((s) => s.familyMembers);
  const setMembers = useSeva((s) => s.setFamilyMembers);
  const [draft, setDraft] = useState<Member>({
    id: "", name: "", role: "student", age: "18-45", education: "class12", category: "General", incomeLakh: 2.5,
  });

  const addMember = () => {
    setMembers([...members, { ...draft, id: Math.random().toString(36).slice(2) }]);
    setDraft({ ...draft, name: "" });
  };
  const removeMember = (id: string) => setMembers(members.filter((x) => x.id !== id));

  if (schemes.length === 0) return null;

  return (
    <section id="family" className="mx-auto w-full max-w-4xl scroll-mt-32 px-4 py-8">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 font-serif text-lg font-bold text-foreground sm:text-xl"
        aria-expanded={open}
      >
        <Users className="h-5 w-5 text-primary" aria-hidden />
        {tt("Help for my whole family", "मेरे पूरे परिवार के लिए सहायता")}
        <ChevronDown className={"h-5 w-5 text-muted-foreground transition-transform " + (open ? "rotate-180" : "")} aria-hidden />
      </button>

      {open && (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-muted-foreground">
            {tt("Add each member once — we will find what fits each of them.", "हर सदस्य को एक बार जोड़ें — हम हर एक के लिए उपयुक्त खोजेंगे।")}
          </p>

          {/* Add member */}
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder={tt("Name (e.g. Ravi)", "नाम (जैसे रवि)")}
                className="h-11 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                aria-label={tt("Member name", "सदस्य का नाम")}
              />
              <select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2 text-sm" aria-label={tt("Role", "भूमिका")}>
                {ROLE_OPTS.map(([id, en, hi]) => <option key={id} value={id}>{tt(en, hi)}</option>)}
              </select>
              <select value={draft.age} onChange={(e) => setDraft({ ...draft, age: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2 text-sm" aria-label={tt("Age", "आयु")}>
                {AGE_OPTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <select value={draft.education} onChange={(e) => setDraft({ ...draft, education: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2 text-sm" aria-label={tt("Education", "शिक्षा")}>
                {EDU_OPTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className="h-11 rounded-lg border border-border bg-background px-2 text-sm" aria-label={tt("Category", "श्रेणी")}>
                {CAT_OPTS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={draft.incomeLakh} onChange={(e) => setDraft({ ...draft, incomeLakh: Number(e.target.value) })} className="h-11 rounded-lg border border-border bg-background px-2 text-sm" aria-label={tt("Family income", "पारिवारिक आय")}>
                {INC_OPTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </div>
            <button type="button" onClick={addMember} className="mt-2 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4" aria-hidden />
              {tt("Add member", "सदस्य जोड़ें")}
            </button>
          </div>

          {/* Member results */}
          {members.map((m) => {
            const matches = rankSchemes(schemes, m, 3);
            return (
              <div key={m.id} className="rounded-xl border border-border bg-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-serif text-base font-bold text-foreground">
                    {m.name || tt("Member", "सदस्य")}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {ROLE_OPTS.find((r) => r[0] === m.role)?.[lang === "hi" ? 2 : 1]}
                    </span>
                  </p>
                  <button type="button" onClick={() => removeMember(m.id)} aria-label={tt("Remove", "हटाएँ")} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {matches.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{tt("No close matches — try the full list.", "कोई करीबी मिलान नहीं — पूरी सूची देखें।")}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {matches.map((x) => (
                      <li key={x.scheme.id}>
                        <Link href={`/schemes/${x.scheme.slug}`} className="flex items-center gap-2 rounded-lg border border-border bg-background p-2.5 hover:bg-secondary">
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-primary">{lang === "hi" && x.scheme.titleHi ? x.scheme.titleHi : x.scheme.title}</span>
                            {x.reasons[0] && <span className="block text-xs text-muted-foreground">{tt(x.reasons[0].en, x.reasons[0].hi)}</span>}
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
