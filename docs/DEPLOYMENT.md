# SevaSaathi — Production Deployment

## Stack
Next.js 16 (standalone) · Prisma · **Postgres** (prod) / SQLite (dev) · optional Redis · z-ai-web-dev-sdk · a small cron worker for the crawler.

## 1. Database (SQLite → Postgres)
1. Set `DATABASE_URL` to your Postgres URL.
2. In `prisma/schema.prisma`, set `datasource.provider = "postgresql"`.
3. `npx prisma migrate deploy` (or `db push`), then run the seed once.

> The JSON-as-string fields (eligibility/documents/steps) are portable as-is. For Postgres you may later switch them to `Json` columns.

## 2. Secrets (required)
Copy `.env.example` → `.env` and set real values. **Production boot fails fast** (`src/lib/env.ts` via `src/instrumentation.ts`) if any of these are missing or still dev defaults:
- `AUTH_SECRET` (32+ random chars)
- `APP_ENCRYPTION_KEY` (`openssl rand -base64 32`)
- `DATABASE_URL`
- `SMS_PROVIDER` ≠ `console` (+ Twilio/Gupshup creds)
- `CASEWORKER_PASSCODE` ≠ demo

## 3. Build & run
```
npm install
npm run build      # next build (standalone)
NODE_ENV=production node .next/standalone/server.js
```
Security headers + CSP are applied in `next.config.ts`; HTTPS/TLS via the bundled `Caddyfile` or your reverse proxy.

## 4. Scale
- `REDIS_URL` enables durable, multi-instance rate limiting (`rateLimitDurable`).
- `/api/schemes` is edge-cached (`s-maxage`); the PWA service worker caches scheme data for low-bandwidth repeat visits.

## 5. Background crawler (hybrid freshness)
Schedule the cron to keep the scheme/job pool fresh:
```
30 2 * * *  APP_BASE_URL=https://… CRAWL_TOKEN=… node mini-services/crawler/crawl.mjs
```
It calls the protected `POST /api/admin/crawl`. Promote reviewed `SchemeCandidate` rows into `Scheme` from the (future) admin console.

## 6. Monitoring
Wire your error monitor (e.g. Sentry) in `src/instrumentation.ts`. The `AuditEvent` table records searches, scans, status changes, exports and deletions for traceability.
