// SSRF-guarded fetch. Server-only.
//
// Any time we fetch a URL that is influenced by external/crawled data (the
// background crawler, the on-demand scan, apply-link health checks) it MUST go
// through here. It blocks requests to private / loopback / link-local / cloud
// metadata addresses and re-validates every redirect hop — the exact class of
// vulnerability (unauthenticated SSRF → metadata/IAM credential theft) that the
// original app shipped with.

import { lookup } from "node:dns/promises";
import net from "node:net";

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfError";
  }
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    const o = Number(p);
    if (!Number.isInteger(o) || o < 0 || o > 255) return null;
    n = (n << 8) | o;
  }
  return n >>> 0;
}

function inCidr(ipInt: number, base: string, bits: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/** Is this resolved IP address private / loopback / link-local / metadata? */
export function isBlockedIp(ip: string): boolean {
  const fam = net.isIP(ip);
  if (fam === 4) {
    const n = ipv4ToInt(ip);
    if (n === null) return true;
    return (
      inCidr(n, "0.0.0.0", 8) || // "this network"
      inCidr(n, "10.0.0.0", 8) || // private
      inCidr(n, "100.64.0.0", 10) || // CGNAT
      inCidr(n, "127.0.0.0", 8) || // loopback
      inCidr(n, "169.254.0.0", 16) || // link-local + cloud metadata (169.254.169.254)
      inCidr(n, "172.16.0.0", 12) || // private
      inCidr(n, "192.0.0.0", 24) ||
      inCidr(n, "192.168.0.0", 16) || // private
      inCidr(n, "198.18.0.0", 15) || // benchmarking
      inCidr(n, "224.0.0.0", 4) || // multicast
      inCidr(n, "240.0.0.0", 4) // reserved
    );
  }
  if (fam === 6) {
    const low = ip.toLowerCase();
    // IPv4-mapped (::ffff:a.b.c.d) — validate the embedded v4.
    const mapped = low.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isBlockedIp(mapped[1]);
    return (
      low === "::1" || // loopback
      low === "::" ||
      low.startsWith("fe80") || // link-local
      low.startsWith("fc") || // unique-local fc00::/7
      low.startsWith("fd") ||
      low.startsWith("ff") // multicast
    );
  }
  return true; // not a valid IP literal → block
}

export type SafeFetchOptions = Omit<RequestInit, "signal"> & {
  timeoutMs?: number;
  maxRedirects?: number;
  /** Allowed destination ports. Default: 80 and 443 only. */
  allowedPorts?: number[];
};

async function assertHostAllowed(host: string, allowedPorts: number[], port: string) {
  const p = port ? Number(port) : 0;
  const effectivePort = p || 443;
  if (!allowedPorts.includes(effectivePort)) {
    throw new SsrfError(`Port ${effectivePort} is not allowed`);
  }
  // If the host is a literal IP, validate directly; else resolve all addresses.
  if (net.isIP(host)) {
    if (isBlockedIp(host)) throw new SsrfError(`Blocked IP address: ${host}`);
    return;
  }
  let addrs: { address: string }[];
  try {
    addrs = await lookup(host, { all: true });
  } catch {
    throw new SsrfError(`DNS resolution failed for ${host}`);
  }
  if (addrs.length === 0) throw new SsrfError(`No DNS records for ${host}`);
  for (const a of addrs) {
    if (isBlockedIp(a.address)) {
      throw new SsrfError(`${host} resolves to blocked address ${a.address}`);
    }
  }
}

/**
 * Fetch a URL with SSRF protection. Validates the scheme, port and every
 * redirect hop against the private-address denylist. Throws SsrfError if the
 * target is disallowed.
 */
export async function safeFetch(
  input: string,
  options: SafeFetchOptions = {}
): Promise<Response> {
  const {
    timeoutMs = 10_000,
    maxRedirects = 4,
    allowedPorts = [80, 443],
    ...init
  } = options;

  let currentUrl = input;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let u: URL;
    try {
      u = new URL(currentUrl);
    } catch {
      throw new SsrfError(`Invalid URL: ${currentUrl}`);
    }
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      throw new SsrfError(`Disallowed protocol: ${u.protocol}`);
    }
    await assertHostAllowed(u.hostname, allowedPorts, u.port);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(u.toString(), {
        ...init,
        redirect: "manual",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    // Follow redirects manually so we can re-validate each hop.
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return res;
      currentUrl = new URL(loc, u).toString();
      continue;
    }
    return res;
  }
  throw new SsrfError("Too many redirects");
}
