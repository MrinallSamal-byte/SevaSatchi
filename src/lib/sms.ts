// SMS delivery abstraction for OTP + reminders. Server-only.
//
// Provider is selected by SMS_PROVIDER:
//   console (default/dev) — logs the message, never sends. The OTP route shows
//     the code on screen in this mode.
//   twilio                — Twilio REST API (TWILIO_ACCOUNT_SID / _AUTH_TOKEN /
//     TWILIO_FROM).
//   gupshup               — Gupshup HTTP API (GUPSHUP_API_KEY / GUPSHUP_SOURCE).
//
// Returns a structured result; callers decide whether to surface failures.

export type SmsResult = {
  ok: boolean;
  provider: string;
  id?: string;
  error?: string;
};

function normalisePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  // Indian 10-digit numbers → prefix +91.
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
}

async function sendTwilio(to: string, body: string): Promise<SmsResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (!sid || !token || !from) {
    return { ok: false, provider: "twilio", error: "Twilio credentials not configured" };
  }
  const params = new URLSearchParams({ To: to, From: from, Body: body });
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = (await res.json()) as { sid?: string; message?: string };
    if (!res.ok) return { ok: false, provider: "twilio", error: data.message ?? `HTTP ${res.status}` };
    return { ok: true, provider: "twilio", id: data.sid };
  } catch (e) {
    return { ok: false, provider: "twilio", error: e instanceof Error ? e.message : "send failed" };
  }
}

async function sendGupshup(to: string, body: string): Promise<SmsResult> {
  const apiKey = process.env.GUPSHUP_API_KEY;
  const source = process.env.GUPSHUP_SOURCE;
  if (!apiKey || !source) {
    return { ok: false, provider: "gupshup", error: "Gupshup credentials not configured" };
  }
  const params = new URLSearchParams({
    channel: "sms",
    source,
    destination: to.replace(/^\+/, ""),
    message: body,
  });
  try {
    const res = await fetch("https://api.gupshup.io/sm/api/v1/msg", {
      method: "POST",
      headers: { apikey: apiKey, "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!res.ok) return { ok: false, provider: "gupshup", error: data.message ?? `HTTP ${res.status}` };
    return { ok: true, provider: "gupshup", id: data.messageId };
  } catch (e) {
    return { ok: false, provider: "gupshup", error: e instanceof Error ? e.message : "send failed" };
  }
}

/** Send an SMS via the configured provider. */
export async function sendSms(phone: string, message: string): Promise<SmsResult> {
  const provider = (process.env.SMS_PROVIDER || "console").toLowerCase();
  const to = normalisePhone(phone);
  switch (provider) {
    case "twilio":
      return sendTwilio(to, message);
    case "gupshup":
      return sendGupshup(to, message);
    case "console":
    default:
      console.log(`[sms:console] to=${to} message=${JSON.stringify(message)}`);
      return { ok: true, provider: "console" };
  }
}

/** Whether the active provider shows the OTP on screen (dev/console mode). */
export function smsIsDevMode(): boolean {
  return (process.env.SMS_PROVIDER || "console").toLowerCase() === "console";
}
