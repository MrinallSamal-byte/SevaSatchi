import { describe, it, expect } from "vitest";
import { signToken, verifyToken } from "../src/lib/auth";

describe("auth token sign/verify", () => {
  it("round-trips a valid token", () => {
    const tok = signToken("user_123", "citizen");
    expect(verifyToken(tok)).toEqual({ userId: "user_123", role: "citizen" });
  });

  it("rejects tampered, malformed, null and empty tokens", () => {
    const tok = signToken("u", "citizen");
    expect(verifyToken(tok + "x")).toBeNull(); // tampered mac
    expect(verifyToken("a.b.c")).toBeNull(); // wrong part count
    expect(verifyToken("a.b.c.d")).toBeNull(); // bad mac
    expect(verifyToken(null)).toBeNull();
    expect(verifyToken("")).toBeNull();
  });
});
