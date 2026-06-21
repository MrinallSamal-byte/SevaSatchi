// Append-only audit log for searches, scans, status changes and admin actions.
// PII is stripped defensively before persisting. Never throws to the caller.

import { db } from "@/lib/db";

const PII_KEY = /email|phone|aadhaar|aadhar|name|address|otp|password|dob|account/i;

function stripPii(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (PII_KEY.test(k)) continue;
    if (typeof v === "string") out[k] = v.slice(0, 200);
    else if (typeof v === "number" || typeof v === "boolean") out[k] = v;
  }
  return out;
}

export async function audit(
  action: string,
  opts: { sessionId?: string; userId?: string; ip?: string; detail?: Record<string, unknown> } = {}
): Promise<void> {
  try {
    await db.auditEvent.create({
      data: {
        action,
        sessionId: opts.sessionId ?? null,
        userId: opts.userId ?? null,
        ip: opts.ip ?? null,
        detail: JSON.stringify(stripPii(opts.detail ?? {})),
      },
    });
  } catch (e) {
    // Audit logging must never break the request path.
    console.warn("[audit] failed", e);
  }
}
