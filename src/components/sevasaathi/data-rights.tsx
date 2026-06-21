"use client";

import { useEffect, useState } from "react";
import { Download, Trash2, Loader2 } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";

/**
 * DPDP data-subject controls: download a copy of, or permanently delete, all
 * data held against this device's anonymous session. No account required.
 */
export function DataRights() {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const [sessionId, setSessionId] = useState("");
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    void useSeva.persist.rehydrate();
    setSessionId(useSeva.getState().sessionId);
  }, []);

  const exportData = async () => {
    if (!sessionId) {
      setMsg(tt("No data found on this device.", "इस डिवाइस पर कोई डेटा नहीं मिला।"));
      return;
    }
    setBusy("export");
    setMsg("");
    try {
      const res = await fetch(`/api/me/export?sessionId=${encodeURIComponent(sessionId)}`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "my-sevasaathi-data.json";
      a.click();
      URL.revokeObjectURL(url);
      setMsg(tt("Your data was downloaded.", "आपका डेटा डाउनलोड हो गया।"));
    } catch {
      setMsg(tt("Could not export right now.", "अभी निर्यात नहीं हो सका।"));
    } finally {
      setBusy(null);
    }
  };

  const deleteData = async () => {
    if (!sessionId) {
      setMsg(tt("No data found on this device.", "इस डिवाइस पर कोई डेटा नहीं मिला।"));
      return;
    }
    if (!window.confirm(tt("Delete ALL your data on this device? This cannot be undone.", "इस डिवाइस का सारा डेटा मिटाएँ? यह वापस नहीं किया जा सकता।"))) {
      return;
    }
    setBusy("delete");
    setMsg("");
    try {
      await fetch(`/api/me/delete?sessionId=${encodeURIComponent(sessionId)}`, { method: "DELETE" });
      setMsg(tt("Your data has been permanently deleted.", "आपका डेटा स्थायी रूप से मिटा दिया गया है।"));
    } catch {
      setMsg(tt("Could not delete right now.", "अभी मिटा नहीं सके।"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={exportData}
          disabled={busy !== null}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
        >
          {busy === "export" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
          {tt("Download my data", "मेरा डेटा डाउनलोड करें")}
        </button>
        <button
          type="button"
          onClick={deleteData}
          disabled={busy !== null}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-destructive/40 bg-card px-4 text-sm font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
        >
          {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
          {tt("Delete my data", "मेरा डेटा मिटाएँ")}
        </button>
      </div>
      {msg && <p className="mt-2 text-sm font-medium text-primary">{msg}</p>}
    </div>
  );
}
