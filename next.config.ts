import type { NextConfig } from "next";

// Content-Security-Policy: allow self + inline (Next needs unsafe-inline for
// styles/hydration in dev) + blob: for TTS audio + data: for images.
const allowEval = process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : "";
const csp = [
  "default-src 'self'",
  // unsafe-eval is only needed by the dev React-refresh runtime; dropped in prod.
  `script-src 'self' 'unsafe-inline'${allowEval}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "media-src 'none'",
  "connect-src 'self' https:",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // HSTS — only meaningful over HTTPS; harmless in dev.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    // The build now type-checks (the codebase is clean under strict + noImplicitAny).
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  devIndicators: false,
  async headers() {
    // NOTE: per-route Cache-Control is set by the route handlers themselves
    // (src/app/api/schemes/route.ts) so success and error responses can differ
    // (no-store on error). Defining it here too would conflict and could cache
    // 500s — so the scheme cache headers intentionally live only in the routes.
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
