// Centralised environment access + production safety assertions. Server-only.
//
// In production we must NOT run with dev-default secrets or a missing database.
// assertProductionEnv() throws at boot (called from instrumentation) so a
// misconfigured deploy fails fast instead of silently leaking the dev key.

const DEV_DEFAULTS = new Set(["dev-secret-change-in-prod", "", undefined]);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  databaseUrl: process.env.DATABASE_URL,
  authSecret: process.env.AUTH_SECRET ?? "dev-secret-change-in-prod",
  smsProvider: (process.env.SMS_PROVIDER ?? "console").toLowerCase(),
  caseworkerPasscode: process.env.CASEWORKER_PASSCODE ?? "seva2026",
  redisUrl: process.env.REDIS_URL,
  encryptionKey: process.env.APP_ENCRYPTION_KEY,
};

/** Throw if production is misconfigured. Call once at startup. */
export function assertProductionEnv(): void {
  if (!env.isProd) return;
  const problems: string[] = [];

  if (DEV_DEFAULTS.has(process.env.AUTH_SECRET)) {
    problems.push("AUTH_SECRET is unset or still the dev default");
  } else if ((process.env.AUTH_SECRET ?? "").length < 16) {
    problems.push("AUTH_SECRET is too short (use at least 16 random characters)");
  }
  if (!env.databaseUrl) {
    problems.push("DATABASE_URL is not set");
  }
  // The encryption key must be present AND a valid base64 32-byte key, or the
  // document vault would fail closed only lazily at first use. Validate at boot.
  if (!env.encryptionKey) {
    problems.push("APP_ENCRYPTION_KEY is not set (required for the document vault)");
  } else {
    let keyBytes = 0;
    try {
      keyBytes = Buffer.from(env.encryptionKey, "base64").length;
    } catch {
      keyBytes = 0;
    }
    if (keyBytes !== 32) {
      problems.push("APP_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
    }
  }
  if (env.smsProvider === "console") {
    problems.push("SMS_PROVIDER=console in production (OTP codes would be shown on screen, not sent)");
  }
  if (DEV_DEFAULTS.has(process.env.CASEWORKER_PASSCODE) || env.caseworkerPasscode === "seva2026") {
    problems.push("CASEWORKER_PASSCODE is unset or still the demo value");
  }

  if (problems.length) {
    throw new Error(
      "Refusing to start in production with insecure configuration:\n  - " +
        problems.join("\n  - ")
    );
  }
}
