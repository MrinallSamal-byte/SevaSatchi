"use client";

import { useEffect } from "react";

/** Registers the service worker on the client (PWA / offline-first). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    // Only register in production-like contexts; in dev it can cache stale assets.
    const swUrl = "/sw.js";
    navigator.serviceWorker
      .register(swUrl, { scope: "/" })
      .then(() => {
        // registered
      })
      .catch((err) => {
        // Silent failure — SW is a progressive enhancement.
        console.warn("SW registration failed:", err);
      });
  }, []);

  return null;
}
