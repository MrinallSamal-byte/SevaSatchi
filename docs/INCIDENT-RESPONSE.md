# SevaSaathi — Incident Response Runbook

A short, actionable plan for a personal-data incident (DPDP Act, 2023).

## 1. Severity

| Level | Example |
|-------|---------|
| **P0** | Document vault contents or phone numbers exposed; database breach |
| **P1** | OTP abuse at scale; auth bypass; SSRF reaching internal services |
| **P2** | Single-account data exposure; non-PII data leak |
| **P3** | Suspicious activity, no confirmed exposure |

## 2. First 60 minutes

1. **Contain** — rotate `AUTH_SECRET`, `APP_ENCRYPTION_KEY`, `CRAWL_TOKEN`, SMS provider keys, and the DB credentials. Revoke active sessions.
2. **Preserve** — snapshot logs, the `AuditEvent` table, and the DB. Do not wipe.
3. **Assess** — what data, how many data principals, encrypted or not. Document vault blobs are AES-256-GCM encrypted at rest; confirm whether the key was also exposed.
4. **Stop the bleed** — disable the affected route/feature (e.g. take `/api/documents` offline) if exploitation is ongoing.

## 3. Notification (DPDP)

- Notify the **Data Protection Board of India** and **affected data principals** without undue delay for a confirmed personal-data breach.
- Notice content: what happened, data involved, likely consequences, measures taken, and the safety steps users should take (e.g. ignore calls asking for OTP).
- Grievance Officer (`grievance@sevasaathi.gov.in`) coordinates communications.

## 4. Eradicate & recover

1. Patch the root cause; add a regression test.
2. Re-issue credentials; force re-auth.
3. Restore from a clean backup if integrity is in doubt.
4. Re-enable features only after verification.

## 5. Post-incident

- Write a blameless post-mortem (timeline, root cause, detection gap, fixes).
- File follow-up hardening tasks.
- Review whether `AuditEvent` retention and alerting were sufficient.

## Key levers in this codebase
- Secrets & assertions: `src/lib/env.ts` (fails boot on insecure prod config).
- Encryption: `src/lib/crypto.ts` (documents at rest).
- SSRF guard: `src/lib/safe-fetch.ts`.
- Rate limits: `src/lib/rate-limit.ts`.
- Audit trail: `src/lib/audit.ts` → `AuditEvent` table.
- Data-subject rights: `POST /api/me/export`, `DELETE /api/me/delete`.
