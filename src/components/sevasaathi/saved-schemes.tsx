"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { useSeva, t, type Lang } from "@/lib/store";
import type { SerializedScheme } from "@/lib/scheme";
import { SchemeCard } from "@/components/sevasaathi/scheme-card";

/** Schemes the citizen bookmarked, shown as a quick "come back to these" list. */
export function SavedSchemes({
  schemes,
  onAsk,
}: {
  schemes: SerializedScheme[];
  onAsk: (s: SerializedScheme, q?: string) => void;
}) {
  const { lang } = useSeva();
  const tt = (en: string, hi: string) => t(en, hi, lang as Lang);
  const saved = useSeva((s) => s.saved);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    void useSeva.persist.rehydrate();
    setHydrated(true);
  }, []);

  const items = schemes.filter((s) => saved.includes(s.slug));
  if (!hydrated || items.length === 0) return null;

  return (
    <section id="saved" className="mx-auto w-full max-w-6xl scroll-mt-32 px-4 py-8">
      <div className="mb-4 flex items-center gap-2">
        <Bookmark className="h-5 w-5 text-primary" aria-hidden />
        <h2 className="font-serif text-xl font-bold text-foreground sm:text-2xl">
          {tt("Saved for later", "बाद के लिए सहेजे")}
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <SchemeCard key={s.id} scheme={s} onAsk={onAsk} />
        ))}
      </div>
    </section>
  );
}
