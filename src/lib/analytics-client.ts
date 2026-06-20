"use client";

/**
 * Privacy-first analytics client. Fires cookieless events to /api/event.
 * No PII is sent — only the anonymous sessionId + event name + non-PII props.
 */

let sessionId: string | null = null;

export function setAnalyticsSession(id: string) {
  sessionId = id;
}

export async function trackEvent(name: string, props: Record<string, unknown> = {}) {
  try {
    // Strip any potential PII from props (defensive).
    const safe: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(props)) {
      if (/email|phone|aadhaar|name|address|otp|password/i.test(k)) continue;
      safe[k] = v;
    }
    // Use sendBeacon for non-blocking, fallback to fetch.
    const body = JSON.stringify({ name, props: safe, sessionId });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/event", blob);
    } else {
      fetch("/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // analytics must never break the UI
  }
}
