import { describe, it, expect } from "vitest";
import { encryptString, decryptString, isEncrypted, sha256Hex } from "../src/lib/crypto";

describe("crypto (document vault)", () => {
  it("round-trips AES-256-GCM and never leaks plaintext", () => {
    const pt = "income certificate ₹12345";
    const ct = encryptString(pt);
    expect(isEncrypted(ct)).toBe(true);
    expect(ct).not.toContain(pt);
    expect(decryptString(ct)).toBe(pt);
  });

  it("passes legacy plaintext through unchanged", () => {
    expect(decryptString("plain-legacy-value")).toBe("plain-legacy-value");
  });

  it("throws on a malformed v1 value", () => {
    expect(() => decryptString("v1:onlyonepart")).toThrow();
  });

  it("sha256Hex is stable and 64 lowercase hex chars", () => {
    expect(sha256Hex("123456")).toMatch(/^[0-9a-f]{64}$/);
    expect(sha256Hex("a")).toBe(sha256Hex("a"));
    expect(sha256Hex("a")).not.toBe(sha256Hex("b"));
  });
});
