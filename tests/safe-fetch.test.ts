import { describe, it, expect } from "vitest";
import { isBlockedIp } from "../src/lib/safe-fetch";

describe("isBlockedIp (SSRF guard)", () => {
  it("blocks cloud-metadata, private, loopback and link-local addresses", () => {
    for (const ip of [
      "169.254.169.254", // cloud metadata
      "127.0.0.1",
      "10.0.0.1",
      "192.168.1.1",
      "172.16.0.1",
      "100.64.0.1", // CGNAT
      "0.0.0.0",
      "::1",
      "fd00::1",
      "fe80::1",
    ]) {
      expect(isBlockedIp(ip), ip).toBe(true);
    }
  });

  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "2001:4860:4860::8888"]) {
      expect(isBlockedIp(ip), ip).toBe(false);
    }
  });

  it("blocks IPv4-mapped private IPv6 and non-IP garbage", () => {
    expect(isBlockedIp("::ffff:10.0.0.1")).toBe(true);
    expect(isBlockedIp("not-an-ip")).toBe(true);
  });
});
