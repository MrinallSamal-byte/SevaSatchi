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

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-fontsize", fontSize);
    if (highContrast) root.setAttribute("data-contrast", "high");
    else root.removeAttribute("data-contrast");
  }, [fontSize, highContrast]);

  return null;
}
