"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  Trash2,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  Lock,
} from "lucide-react";
import { useSeva, t } from "@/lib/store";
import { toast } from "@/hooks/use-toast";
import { DigiLockerConnect } from "@/components/sevasaathi/digilocker-connect";

type Doc = {
  id: string;
  docType: string;
  label: string;
  verifyStatus: string;
  verifyNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
  schemeId: string | null;
};

const DOC_TYPES = [
  { id: "caste_certificate", en: "Caste certificate", hi: "जाति प्रमाणपत्र" },
  { id: "income_certificate", en: "Income certificate", hi: "आय प्रमाणपत्र" },
  { id: "aadhaar", en: "Aadhaar (last 4 digits only)", hi: "आधार (केवल अंतिम 4 अंक)" },
  { id: "bank_passbook", en: "Bank passbook", hi: "बैंक पासबुक" },
  { id: "mark_sheet", en: "Mark sheet", hi: "मार्कशीट" },
  { id: "photo", en: "Photograph", hi: "फ़ोटो" },
  { id: "bonafide", en: "Bonafide certificate", hi: "बोनाफाइड प्रमाणपत्र" },
  { id: "other", en: "Other", hi: "अन्य" },
];

export function DocumentVault() {
  const { lang, sessionId } = useSeva();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [docType, setDocType] = useState(DOC_TYPES[0].id);
  const [label, setLabel] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/documents?sessionId=${encodeURIComponent(sessionId)}`);
      const data = await res.json();
      setDocs(data.documents ?? []);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the session changes
  useEffect(() => {
    load();
  }, [sessionId]);

  const onFile = async (file: File) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast({
        title: t("File too large", "फ़ाइल बड़ी है", lang),
        description: t("Maximum 3 MB.", "अधिकतम 3 MB।", lang),
        variant: "destructive",
      });
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          docType,
          label: label || DOC_TYPES.find((d) => d.id === docType)?.en || "Document",
          dataUrl,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast({ title: t("Document stored", "दस्तावेज़ सहेजा गया", lang) });
      setLabel("");
      await load();
    } catch (e) {
      toast({
        title: t("Upload failed", "अपलोड विफल", lang),
        description: e instanceof Error ? e.message : "",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const verify = async (id: string) => {
    setVerifying(id);
    try {
      const res = await fetch("/api/documents/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, sessionId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      toast({
        title:
          data.verifyStatus === "verified"
            ? t("Document verified", "दस्तावेज़ सत्यापित", lang)
            : data.verifyStatus === "insufficient"
            ? t("Document needs attention", "दस्तावेज़ में सुधार आवश्यक", lang)
            : t("Checked", "जाँचा गया", lang),
        description: data.verifyNote?.slice(0, 120),
      });
      await load();
    } catch (e) {
      toast({
        title: t("Verification failed", "सत्यापन विफल", lang),
        description: e instanceof Error ? e.message : "",
        variant: "destructive",
      });
    } finally {
      setVerifying(null);
    }
  };

  const remove = async (id: string) => {
    try {
      await fetch(`/api/documents?id=${id}&sessionId=${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      await load();
      toast({ title: t("Document removed", "दस्तावेज़ हटाया गया", lang) });
    } catch {
      // ignore
    }
  };

  const tt = (en: string, hi: string) => t(en, hi, lang);

  return (
    <section id="document-vault" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 border-b-2 border-primary pb-2">
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Document Vault", "दस्तावेज़ वॉल्ट")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {tt(
            "Photograph your certificates once and store them securely on this device. Verify whether a document is sufficient before applying.",
            "अपने प्रमाणपत्र एक बार फ़ोटो करके इस डिवाइस पर सुरक्षित रखें। आवेदन से पहले जाँचें कि दस्तावेज़ पर्याप्त है या नहीं।"
          )}
        </p>
      </div>

      {/* Pull official documents from DigiLocker */}
      <DigiLockerConnect onImported={load} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Upload form */}
        <div className="gov-section">
          <div className="gov-section-header">
            <p className="text-xs font-bold uppercase tracking-wide text-foreground">
              {tt("Upload a document", "दस्तावेज़ अपलोड करें")}
            </p>
          </div>
          <div className="space-y-3 p-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground" htmlFor="doc-type">
                {tt("Document type", "दस्तावेज़ प्रकार")}
              </label>
              <select
                id="doc-type"
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="gov-btn h-10 w-full border border-border bg-card px-2 text-sm font-medium text-foreground"
              >
                {DOC_TYPES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {tt(d.en, d.hi)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-muted-foreground" htmlFor="doc-label">
                {tt("Label (optional)", "लेबल (वैकल्पिक)")}
              </label>
              <input
                id="doc-label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={tt("e.g. Income cert 2026", "जैसे आय प्रमाणपत्र 2026")}
                className="gov-btn h-10 w-full border border-border bg-card px-3 text-sm text-foreground"
              />
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onFile(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="gov-btn inline-flex h-10 w-full items-center justify-center gap-2 border border-primary bg-primary text-sm font-bold text-primary-foreground no-underline hover:bg-primary/90 disabled:opacity-50"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
              {uploading ? tt("Uploading…", "अपलोड हो रहा…") : tt("Select file & upload", "फ़ाइल चुनें व अपलोड करें")}
            </button>
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3" aria-hidden />
              {tt(
                "Stored encrypted on this device only. SevaSaathi never requests your full Aadhaar number.",
                "केवल इस डिवाइस पर सुरक्षित। सेवासाथी कभी पूरा आधार नंबर नहीं माँगता।"
              )}
            </p>
          </div>
        </div>

        {/* Stored documents */}
        <div className="gov-section">
          <div className="gov-section-header flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-foreground">
              {tt("Stored documents", "सहेजे गए दस्तावेज़")}
            </p>
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-hidden />}
          </div>
          <div className="p-3">
            {docs.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                {tt("No documents stored yet.", "अभी कोई दस्तावेज़ सहेजा नहीं।")}
              </p>
            ) : (
              <ul className="space-y-2">
                {docs.map((d) => (
                  <li key={d.id} className="border border-border bg-card p-2.5">
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{d.label}</p>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                          {d.docType.replace(/_/g, " ")} · {new Date(d.createdAt).toLocaleDateString("en-GB")}
                        </p>
                        {d.verifyNote && (
                          <p className="mt-1 text-xs text-muted-foreground">{d.verifyNote.slice(0, 140)}</p>
                        )}
                      </div>
                      <StatusBadge status={d.verifyStatus} />
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => verify(d.id)}
                        disabled={verifying === d.id}
                        className="gov-btn inline-flex h-7 items-center gap-1 border border-border bg-card px-2 text-[11px] font-semibold text-foreground no-underline hover:bg-secondary disabled:opacity-50"
                      >
                        {verifying === d.id ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <ShieldQuestion className="h-3 w-3" aria-hidden />}
                        {tt("Verify", "सत्यापित करें")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(d.id)}
                        className="gov-btn inline-flex h-7 items-center gap-1 border border-border bg-card px-2 text-[11px] font-semibold text-destructive no-underline hover:bg-secondary"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                        {tt("Remove", "हटाएँ")}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "verified")
    return (
      <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Verified
      </span>
    );
  if (status === "insufficient")
    return (
      <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden /> Insufficient
      </span>
    );
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
      <ShieldQuestion className="h-3.5 w-3.5" aria-hidden /> Unchecked
    </span>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
