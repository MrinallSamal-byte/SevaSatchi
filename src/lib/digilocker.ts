// DigiLocker integration. Server-only.
//
// Lets a citizen connect their DigiLocker account (OAuth 2.0) and pull their
// official issued documents (Aadhaar, PAN, marksheets, caste/income/income
// certificates, driving licence, etc.) straight into the encrypted vault — no
// photographing required. All outbound calls go through the SSRF guard.
//
// Requires DigiLocker partner credentials (apply at https://partners.digitallocker.gov.in):
//   DIGILOCKER_CLIENT_ID, DIGILOCKER_CLIENT_SECRET, DIGILOCKER_REDIRECT_URI
//   DIGILOCKER_BASE (optional, defaults to the Meripehchaan host)
// Without them the feature reports "not configured" and the rest of the app is
// unaffected.

import crypto from "node:crypto";
import { safeFetch } from "@/lib/safe-fetch";

const BASE = process.env.DIGILOCKER_BASE || "https://digilocker.meripehchaan.gov.in";

// --- Signed OAuth `state` (carries the session id + CSRF protection) --------
function stateSecret(): string {
  return process.env.AUTH_SECRET || "dev-secret-change-in-prod";
}

export function signState(sessionId: string): string {
  const payload = Buffer.from(sessionId).toString("base64url");
  const mac = crypto.createHmac("sha256", stateSecret()).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function verifyState(state: string): string | null {
  const [payload, mac] = (state || "").split(".");
  if (!payload || !mac) return null;
  const expected = crypto.createHmac("sha256", stateSecret()).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return Buffer.from(payload, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function isConfigured(): boolean {
  return !!(
    process.env.DIGILOCKER_CLIENT_ID &&
    process.env.DIGILOCKER_CLIENT_SECRET &&
    process.env.DIGILOCKER_REDIRECT_URI
  );
}

export function getAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.DIGILOCKER_CLIENT_ID || "",
    redirect_uri: process.env.DIGILOCKER_REDIRECT_URI || "",
    state,
    // Request access to the user's issued documents.
    dl_flow: "signup",
  });
  return `${BASE}/public/oauth2/1/authorize?${params.toString()}`;
}

export type DigiLockerToken = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  digilockerid?: string;
  name?: string;
};

async function tokenRequest(body: Record<string, string>): Promise<DigiLockerToken> {
  const res = await safeFetch(`${BASE}/public/oauth2/2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
    timeoutMs: 12_000,
  });
  if (!res.ok) {
    throw new Error(`DigiLocker token request failed (${res.status})`);
  }
  return (await res.json()) as DigiLockerToken;
}

export async function exchangeCode(code: string): Promise<DigiLockerToken> {
  return tokenRequest({
    grant_type: "authorization_code",
    code,
    client_id: process.env.DIGILOCKER_CLIENT_ID || "",
    client_secret: process.env.DIGILOCKER_CLIENT_SECRET || "",
    redirect_uri: process.env.DIGILOCKER_REDIRECT_URI || "",
  });
}

export async function refreshToken(refresh: string): Promise<DigiLockerToken> {
  return tokenRequest({
    grant_type: "refresh_token",
    refresh_token: refresh,
    client_id: process.env.DIGILOCKER_CLIENT_ID || "",
    client_secret: process.env.DIGILOCKER_CLIENT_SECRET || "",
  });
}

export type IssuedDoc = {
  name: string;
  type: string;
  uri: string;
  issuer?: string;
  date?: string;
  mime?: string;
  doctype?: string;
  description?: string;
};

/** List the documents issued to the user inside DigiLocker. */
export async function listIssuedDocuments(accessToken: string): Promise<IssuedDoc[]> {
  const res = await safeFetch(`${BASE}/public/oauth2/2/files/issued`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    timeoutMs: 12_000,
  });
  if (!res.ok) throw new Error(`DigiLocker list failed (${res.status})`);
  const data = (await res.json()) as { items?: unknown[] } | unknown[];
  const items = Array.isArray(data) ? data : (data.items ?? []);
  return (items as Record<string, string>[]).map((d) => ({
    name: d.name ?? d.description ?? "Document",
    type: d.type ?? d.doctype ?? "",
    uri: d.uri,
    issuer: d.issuer,
    date: d.date,
    mime: d.mime,
    doctype: d.doctype,
    description: d.description,
  }));
}

/** Pull a single issued document's bytes as a base64 data URL. */
export async function pullDocument(
  accessToken: string,
  uri: string
): Promise<{ dataUrl: string; mime: string }> {
  const res = await safeFetch(`${BASE}/public/oauth2/1/file/${encodeURIComponent(uri)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    timeoutMs: 20_000,
  });
  if (!res.ok) throw new Error(`DigiLocker file fetch failed (${res.status})`);
  const mime = res.headers.get("content-type")?.split(";")[0] || "application/pdf";
  const buf = Buffer.from(await res.arrayBuffer());
  return { dataUrl: `data:${mime};base64,${buf.toString("base64")}`, mime };
}
