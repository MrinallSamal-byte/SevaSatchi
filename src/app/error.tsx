"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Segment-level error boundary. Catches render/data errors in a route and shows
 * a calm, bilingual recovery card instead of Next.js's raw English error screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Central place to forward to an error monitor (see instrumentation.ts).
    console.error("[route error]", error);
  }, [error]);

  return (
    <main id="main-content" className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <div className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h1 className="font-serif text-xl font-bold text-foreground">
          Something went wrong
        </h1>
        <p className="mt-1 text-base text-muted-foreground" lang="hi">
          कुछ गड़बड़ हो गई
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Please try again. If it keeps happening, visit your nearest Common
          Service Centre (CSC) or call the helpline 1800-111-555.
        </p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground" lang="hi">
          कृपया पुनः प्रयास करें। यदि समस्या बनी रहे, तो अपने नज़दीकी CSC पर जाएँ या
          हेल्पलाइन 1800-111-555 पर कॉल करें।
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            Try again / पुनः प्रयास करें
          </button>
          <Link
            href="/"
            className="gov-btn inline-flex h-10 items-center justify-center gap-1.5 border border-border bg-card px-5 text-sm font-semibold text-foreground no-underline hover:bg-secondary"
          >
            Home / मुख्य पृष्ठ
          </Link>
        </div>
      </div>
    </main>
  );
}
