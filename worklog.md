---
Task ID: 1-6
Agent: Z.ai Code (main)
Task: Build SevaSaathi — a live civic-help web platform for India (Next.js 16) that helps low-literacy users on low-end phones discover government scholarships, welfare schemes and job-support schemes, and guides them to a submitted application. Integrate AI Skills (LLM assistant, TTS read-aloud, Web-Search) for accessibility.

Work Log:
- Read project context (Next.js 16 scaffold, Prisma+SQLite, shadcn/ui, z-ai-web-dev-sdk available). Loaded LLM, TTS, Web-Search and VLM skill docs to confirm correct backend SDK usage.
- Prisma schema (`prisma/schema.prisma`): added `Scheme` (bilingual EN/HI title+description+benefit, category, ministry, state, audience, JSON-stored eligibility/documents/steps, portal, deadline, icon, featured) and `Application` (sessionId+schemeId unique, currentStep, completedSteps JSON, status, applicantName) models. Ran `bun run db:push`.
- Seed script (`prisma/seed.ts`): wrote 16 real Indian government schemes with accurate EN+HI content — Post-Matric SC, NMMS, Central Sector College, AICTE Pragati, INSPIRE, PM Vishwakarma, e-SHRAM, Ayushman Bharat PMJAY, PMAY-Gramin, NCS, PMKVY, Stand-Up India, PMMY Mudra, Pre-Matric SC, Beti Bachao Beti Padhao, IGNOAPS. Each has eligibility list, documents list, and 5 step-by-step application instructions in both languages. Ran seed (16 schemes inserted).
- Civic theme (`src/app/globals.css`): saffron primary + deep Indian-green accent palette (oklch), warm cream background, custom slim scrollbar, saffron-gradient utility, low-end-friendly base font-size, Devanagari auto-font on `[lang=hi]`. Avoided blue/indigo per design rules. Light+dark variables.
- Root layout (`src/app/layout.tsx`): added Noto Sans Devanagari font, ThemeProvider (next-themes, light default), SevaSaathi metadata/title, viewport themeColor. Created `src/components/theme-provider.tsx`.
- Shared lib: `src/lib/scheme.ts` (serializeScheme/serializeApplication + CATEGORY_META), `src/lib/store.ts` (Zustand+persist for lang/voiceMode/sessionId, `skipHydration` to avoid SSR mismatch, `t(en,hi,lang)` helper), `src/lib/api.ts` (typed fetchers for schemes/applications/assistant/search/tts), `src/hooks/use-tts-player.ts` (single-audio play/stop queue).
- API routes (all server-side, z-ai-web-dev-sdk backend-only):
  - `GET /api/schemes` — list with category/q/audience/state/featured filters.
  - `GET /api/schemes/[id]` — single scheme with parsed JSON.
  - `GET+POST /api/applications` — list by session; upsert progress (currentStep/completedSteps/status).
  - `POST /api/assistant` — LLM Saathi chatbot with EN+HI system prompts tuned for low-literacy users, optional scheme context injected.
  - `POST /api/tts` — text-to-speech (tongtong voice, 0.95 speed, 1024-char safe truncation) returning audio/wav.
  - `GET /api/search` — web_search via SDK, curates official .gov.in/.nic.in results first.
- Frontend components (`src/components/sevasaathi/`): `header` (sticky, EN/HI toggle, voice-mode switch), `scheme-card` (icon, category badge, benefit, audience, View&Apply + read-aloud), `scheme-detail-dialog` (full info + step-by-step tracker with auto-save + Listen + Ask Saathi + Official Portal + Mark submitted + progress bar), `assistant-widget` (floating chat with suggestions, LLM replies, per-message Listen), `my-applications` (progress cards), `search-panel` (live web search with official badges).
- Main page (`src/app/page.tsx`): sticky header → saffron hero with search → featured strip → profile filters (Everyone/Students/Workers/Women/Seniors) + category tabs → scheme grid (client-side filter of one fetched list, low-bandwidth friendly) → My Applications → live search → voice-mode nudge → sticky footer (min-h-screen flex-col + mt-auto) with disclaimer. Floating assistant + detail dialog mounted at root.
- Lint: clean (0 errors, 0 warnings after removing an unused eslint-disable).
- End-to-end verification with Agent Browser:
  - Home renders fully: hero, featured, 16 scheme cards each with View&Apply + Read aloud, filters, My Applications, search panel, floating Saathi. VLM screenshot analysis confirmed "saffron/orange hero, scheme cards in a grid, filters, footer... polished, fully rendered, and not broken."
  - Scheme detail dialog opens with eligibility, documents, 5 toggleable steps. Ticking steps → POST /api/applications 200 → My Applications card updates to "In progress 2/5 steps done 40%".
  - AI Saathi assistant: sent "How do I register for e-SHRAM?" → POST /api/assistant 200 (2.7s) → clear numbered reply with "registration is free, do not pay anyone" warning.
  - Web search: clicked "नई छात्रवृत्ति 2025" → GET /api/search 200 (3.8s) → 8 results, first = National Scholarship Portal (official badge).
  - TTS read-aloud: clicked card 🔊 → POST /api/tts 200 (1.5s). Direct curl also returned 200, 125KB audio/wav.
  - Language toggle EN↔HI works and persists across reload (H1 renders "अपने लिए सही योजना खोजें…"). Fixed 4 `t()` calls that were missing the `lang` argument (H1, hero paragraph, empty-state, dialog submitted banner).
  - Sticky footer verified: at scroll-bottom on the long page, footer.bottom === viewportHeight (gap_below=0, no overlap, no floating gap).
  - No page errors, no console errors (only HMR/React DevTools info).
- Cleaned up verification screenshots.

Stage Summary:
- SevaSaathi is fully built and browser-verified on the `/` route. Tech: Next.js 16 App Router + TypeScript + Tailwind 4 + shadcn/ui + Prisma(SQLite) + Zustand.
- 16 real Indian government schemes seeded (scholarships/welfare/jobs) with bilingual EN+HI content and step-by-step application guides.
- Three AI Skills integrated server-side via z-ai-web-dev-sdk: LLM (Saathi chatbot), TTS (read-aloud for low-literacy users), Web-Search (live scheme discovery).
- Core civic-help loop works end-to-end: discover → filter by profile/category → read aloud → open detail → track application steps (auto-saved to DB) → mark submitted → resume from "My Applications".
- Design: saffron/green Indian civic palette (no blue/indigo), Devanagari font, mobile-first responsive, large touch targets, sticky footer. Low-bandwidth friendly (one schemes fetch, client-side filtering, slim assets).
- Verification standard met: page renders (VLM-confirmed), every core interaction browser-tested, no runtime/console errors.
