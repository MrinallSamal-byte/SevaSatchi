"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock, LogOut, Search } from "lucide-react";
import Link from "next/link";
import { useSeva, t } from "@/lib/store";
import type { SerializedApplication } from "@/lib/scheme";
import { CATEGORY_META } from "@/lib/scheme";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";

const STORAGE_KEY = "sevasaathi-caseworker-passcode";

export default function CaseworkerPage() {
  const { lang } = useSeva();
  const [passcode, setPasscode] = useState("");
  const [authed, setAuthed] = useState(false);
  const [apps, setApps] = useState<SerializedApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      setPasscode(saved);
      setAuthed(true);
    }
  }, []);

  const load = async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/caseworker?passcode=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Unauthorised");
        setAuthed(false);
        sessionStorage.removeItem(STORAGE_KEY);
        return;
      }
      setApps(data.applications);
      setAuthed(true);
      sessionStorage.setItem(STORAGE_KEY, code);
    } catch {
      setError("Failed to load");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    load(passcode);
  };

  const logout = () => {
    setAuthed(false);
    setPasscode("");
    setApps([]);
    sessionStorage.removeItem(STORAGE_KEY);
  };

  const tt = (en: string, hi: string) => t(en, hi, lang);
  const filtered = apps.filter((a) => {
    if (!q.trim()) return true;
    const ql = q.toLowerCase();
    return (
      a.schemeTitle.toLowerCase().includes(ql) ||
      a.sessionId.toLowerCase().includes(ql) ||
      (a.referenceNumber ?? "").toLowerCase().includes(ql) ||
      a.status.toLowerCase().includes(ql)
    );
  });

  if (!authed) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-md px-4 py-16">
        <div className="gov-section">
          <div className="gov-section-header">
            <p className="text-xs font-bold uppercase tracking-wide text-foreground">
              {tt("Caseworker / NGO Access", "केसवर्कर / एनजीओ पहुँच")}
            </p>
          </div>
          <form onSubmit={submit} className="space-y-3 p-5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4" aria-hidden />
              {tt(
                "Enter the caseworker passcode to view all beneficiary applications.",
                "सभी लाभार्थी आवेदन देखने हेतु केसवर्कर पासकोड दर्ज करें।"
              )}
            </div>
            <Input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={tt("Passcode", "पासकोड")}
              className="h-10 border-border bg-background px-3 text-sm"
              aria-label={tt("Passcode", "पासकोड")}
              autoFocus
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={loading || !passcode}
              className="gov-btn inline-flex h-10 w-full items-center justify-center gap-2 border border-primary bg-primary text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
              {tt("Sign in", "साइन इन करें")}
            </button>
            <p className="text-[11px] text-muted-foreground">
              {tt(
                "Demo passcode: seva2026 (set CASEWORKER_PASSCODE env var in production).",
                "डेमो पासकोड: seva2026 (उत्पादन में CASEWORKER_PASSCODE env वैरिएबल सेट करें)।"
              )}
            </p>
            <Link href="/" className="block text-center text-xs font-semibold text-primary underline">
              {tt("Back to portal", "पोर्टल पर वापस")}
            </Link>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-primary pb-2">
        <div>
          <h1 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
            {tt("Caseworker Dashboard", "केसवर्कर डैशबोर्ड")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tt(
              `${filtered.length} beneficiary application(s)`,
              `${filtered.length} लाभार्थी आवेदन`
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tt("Search…", "खोजें…")}
              className="h-9 w-56 border-border bg-background pl-8 text-sm"
              aria-label={tt("Search applications", "आवेदन खोजें")}
            />
          </div>
          <button
            type="button"
            onClick={logout}
            className="gov-btn inline-flex h-9 items-center gap-1 border border-border bg-card px-3 text-xs font-semibold text-foreground no-underline hover:bg-secondary"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            {tt("Sign out", "साइन आउट")}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="gov-section flex items-center gap-2 p-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {tt("Loading…", "लोड हो रहा…")}
        </div>
      ) : filtered.length === 0 ? (
        <div className="gov-section p-8 text-center text-sm text-muted-foreground">
          {tt("No applications found.", "कोई आवेदन नहीं मिला।")}
        </div>
      ) : (
        <div className="gov-section overflow-x-auto">
          <table className="gov-table">
            <thead>
              <tr>
                <th>{tt("Beneficiary (session)", "लाभार्थी (सत्र)")}</th>
                <th>{tt("Scheme", "योजना")}</th>
                <th>{tt("Cat.", "श्रेणी")}</th>
                <th>{tt("Progress", "प्रगति")}</th>
                <th>{tt("Status", "स्थिति")}</th>
                <th>{tt("Ref. No.", "संदर्भ सं.")}</th>
                <th>{tt("Updated", "अद्यतन")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => {
                const meta = app.schemeCategory ? CATEGORY_META[app.schemeCategory] : undefined;
                return (
                  <tr key={app.id}>
                    <td className="max-w-[120px] truncate font-mono text-[11px] text-muted-foreground" title={app.sessionId}>
                      {app.sessionId.slice(0, 16)}…
                    </td>
                    <td>
                      <a href={`/schemes/${app.schemeSlug}`} className="font-semibold text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                        {app.schemeTitle}
                      </a>
                    </td>
                    <td>
                      <span className="gov-mark">{meta?.mark ?? "—"}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Progress value={app.completedSteps.length * 20} className="h-1.5 w-16" />
                        <span className="text-[11px] text-muted-foreground">{app.completedSteps.length}/5</span>
                      </div>
                    </td>
                    <td className="text-sm font-semibold">{app.status.replace(/_/g, " ")}</td>
                    <td className="text-xs">{app.referenceNumber ?? "—"}</td>
                    <td className="text-xs text-muted-foreground">
                      {new Date(app.updatedAt).toLocaleDateString("en-GB")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
