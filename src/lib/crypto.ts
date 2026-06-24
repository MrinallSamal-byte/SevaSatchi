// Application-level encryption for data at rest (document vault). Server-only.
//
// Uploaded identity/income/caste documents must not sit in the database as
// plaintext base64 (a DB breach would expose them). We encrypt with AES-256-GCM
// before persisting and decrypt on read. Backwards compatible: values not
// carrying the "v1:" prefix are returned as-is (legacy plaintext rows).

import crypto from "node:crypto";

const PREFIX = "v1:";

let cachedKey: Buffer | null = null;

/** Derive the 32-byte key from APP_ENCRYPTION_KEY (base64) or AUTH_SECRET. */
function getKey(): Buffer {
  if (cachedKey) return cachedKey;
  const b64 = process.env.APP_ENCRYPTION_KEY;
  if (b64) {
    const buf = Buffer.from(b64, "base64");
    if (buf.length !== 32) {
      throw new Error("APP_ENCRYPTION_KEY must be 32 bytes (base64-encoded)");
    }
    cachedKey = buf;
    return buf;
  }
  // Fail closed in production: NEVER encrypt citizen documents under a key
  // derived from AUTH_SECRET. A missing key must stop the vault, not silently
  // downgrade to a guessable key. (env.ts also asserts this at boot.)
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_ENCRYPTION_KEY is required in production");
  }
  // Dev-only fallback: derive a stable key from AUTH_SECRET for local testing.
  const secret = process.env.AUTH_SECRET || "dev-secret-change-in-prod";
  cachedKey = crypto.scryptSync(secret, "sevasaathi-doc-vault", 32);
  return cachedKey;
}

/** Encrypt a UTF-8 string. Returns "v1:<iv>:<tag>:<ciphertext>" (all base64). */
export function encryptString(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return (
    PREFIX +
    iv.toString("base64") +
    ":" +
    tag.toString("base64") +
    ":" +
    enc.toString("base64")
  );
}

/** Decrypt a value produced by encryptString. Legacy plaintext passes through. */
export function decryptString(value: string): string {
  if (!value.startsWith(PREFIX)) return value; // legacy plaintext
  const body = value.slice(PREFIX.length);
  const [ivB64, tagB64, dataB64] = body.split(":");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted value");
  }
  const key = getKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

export function isEncrypted(value: string): boolean {
  return value.startsWith(PREFIX);
}

/** SHA-256 hex digest of a UTF-8 string. Shared by the OTP request/verify routes. */
export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}
