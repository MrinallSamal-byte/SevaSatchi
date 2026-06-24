"use client";

import { useEffect } from "react";
import { useSeva } from "@/lib/store";

/**
 * Syncs the persisted accessibility prefs (font size, high contrast) to
 * data attributes on <html>, which the CSS responds to. Runs after hydration
 * to avoid SSR/CSR mismatch.
 */
export function AccessibilityApplier() {
  const fontSize = useSeva((s) => s.fontSize);
  const highContrast = useSeva((s) => s.highContrast);
  const lang = useSeva((s) => s.lang);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-fontsize", fontSize);
    if (highContrast) root.setAttribute("data-contrast", "high");
    else root.removeAttribute("data-contrast");
    // Keep <html lang> in sync so screen readers / auto-translate use the right
    // language (the static lang="en" in layout.tsx is only the initial value).
    root.lang = lang;
  }, [fontSize, highContrast, lang]);

  return null;
}
