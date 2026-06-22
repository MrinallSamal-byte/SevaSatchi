"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Download, Loader2, Link2, CheckCircle2 } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import { toast } from "@/hooks/use-toast";

type IssuedDoc = {
  name: string;
  type: string;
  uri: string;
  issuer?: string;
  date?: string;
  doctype?: string;
};
type Status = { configured: boolean; connected: boolean; name: string | null };

/**
 * Pull official documents straight from DigiLocker into the encrypted vault —
 * no photographing needed. Connects via OAuth, lists the citizen's issued
 * documents, and imports the chosen ones. Degrades to a quiet "coming soon"
 * note when DigiLocker is not configured on the server.
 */
export function DigiLockerConnect({ onImported }: { onImported?: () => void }) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [sessionId, setSessionId] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [docs, setDocs] = useState<IssuedDoc[] | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [imported, setImported] = useState<Set<string>>(new Set());

  const refreshStatus = async (sid: string) => {
    try {
      const r = await fetch(`/api/digilocker/status?sessionId=${encodeURIComponent(sid)}`);
      setStatus(await r.json());
    } catch {
      setStatus({ configured: false, connected: false, name: null });
    }
  };

  useEffect(() => {
    void useSeva.persist.rehydrate();
    const sid = useSeva.getState().sessionId;
    setSessionId(sid);
    if (sid) void refreshStatus(sid);
  }, []);

  const loadDocs = async () => {
    setLoadingDocs(true);
    try {
      const r = await fetch(`/api/digilocker/documents?sessionId=${encodeURIComponent(sessionId)}`);
      const d = await r.json();
      if (d.success) {
        setDocs(d.documents);
      } else {
        setDocs([]);
        toast({
          title: tt("Couldn't load documents", "दस्तावेज़ लोड नहीं हो सके"),
          description: tt("Please check your connection and try again.", "कृपया कनेक्शन जाँचकर पुनः प्रयास करें।"),
          variant: "destructive",
        });
      }
    } catch {
      setDocs([]);
      toast({
        title: tt("Couldn't load documents", "दस्तावेज़ लोड नहीं हो सके"),
        description: tt("Please check your connection and try again.", "कृपया कनेक्शन जाँचकर पुनः प्रयास करें।"),
        variant: "destructive",
      });
    } finally {
      setLoadingDocs(false);
    }
  };

  const importDoc = async (doc: IssuedDoc) => {
    setImporting(doc.uri);
    try {
      const r = await fetch("/api/digilocker/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, uri: doc.uri, name: doc.name, docType: doc.doctype || "digilocker" }),
      });
      const d = await r.json();
      if (d.success) {
        setImported((s) => new Set(s).add(doc.uri));
        onImported?.();
        toast({
          title: tt("Document added", "दस्तावेज़ जोड़ा गया"),
          description: tt("Saved securely to your Document Vault.", "आपके दस्तावेज़ वॉल्ट में सुरक्षित रूप से सहेजा गया।"),
        });
      } else {
        toast({
          title: tt("Import failed", "आयात विफल"),
          description:
            d.error ||
            tt("We couldn't import this document. Please try again.", "हम यह दस्तावेज़ आयात नहीं कर सके। कृपया पुनः प्रयास करें।"),
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: tt("Import failed", "आयात विफल"),
        description: tt("Check your connection and try again.", "कनेक्शन जाँचकर पुनः प्रयास करें।"),
        variant: "destructive",
      });
    } finally {
      setImporting(null);
    }
  };

  if (!status) return null; // status still loading

  // Not configured on the server — quiet, friendly note.
  if (!status.configured) {
    return (
      <div className="mb-4 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
          {tt("Import from DigiLocker", "डिजिलॉकर से आयात करें")}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {tt(
            "DigiLocker import will be available here soon. For now you can upload a photo of your documents below.",
            "डिजिलॉकर आयात यहाँ जल्द उपलब्ध होगा। फ़िलहाल आप नीचे अपने दस्तावेज़ की फ़ोटो अपलोड कर सकते हैं।"
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden />
          {tt("Import from DigiLocker", "डिजिलॉकर से आयात करें")}
        </div>
        {status.connected ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            {tt("Connected", "जुड़ा हुआ")}
            {status.name ? ` · ${status.name}` : ""}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {tt(
          "Bring your official documents (Aadhaar, marksheets, caste/income certificates) directly from DigiLocker — no photographing needed.",
          "अपने आधिकारिक दस्तावेज़ (आधार, मार्कशीट, जाति/आय प्रमाणपत्र) सीधे डिजिलॉकर से लाएँ — फ़ोटो खींचने की ज़रूरत नहीं।"
        )}
      </p>

      {!status.connected ? (
        <a
          href={`/api/digilocker/authorize?sessionId=${encodeURIComponent(sessionId)}`}
          className="mt-3 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90"
        >
          <Link2 className="h-4 w-4" aria-hidden />
          {tt("Connect DigiLocker", "डिजिलॉकर जोड़ें")}
        </a>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={loadDocs}
            disabled={loadingDocs}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
          >
            {loadingDocs ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
            {tt("Show my documents", "मेरे दस्तावेज़ दिखाएँ")}
          </button>

          {docs && docs.length === 0 && !loadingDocs && (
            <p className="mt-2 text-xs text-muted-foreground">
              {tt("No issued documents found in your DigiLocker.", "आपके डिजिलॉकर में कोई जारी दस्तावेज़ नहीं मिला।")}
            </p>
          )}

          {docs && docs.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {docs.map((doc) => {
                const done = imported.has(doc.uri);
                return (
                  <li key={doc.uri} className="flex items-center gap-2 rounded-lg border border-border bg-card p-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">{doc.name}</span>
                      {doc.issuer && <span className="block truncate text-[11px] text-muted-foreground">{doc.issuer}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => importDoc(doc)}
                      disabled={importing === doc.uri || done}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      {importing === doc.uri ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      ) : done ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <Download className="h-3.5 w-3.5" aria-hidden />
                      )}
                      {done ? tt("Added", "जोड़ा") : tt("Import", "आयात")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
