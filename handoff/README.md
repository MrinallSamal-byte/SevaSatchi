# SevaSaathi — Frontend Design Handoff

## What's in this folder

Four updated components that apply the **Direction A — Trusted Institutional** design
from the interactive prototype (`SevaSaathi A.dc.html`) to your existing Next.js codebase.
Drop them into `src/components/sevasaathi/` and they slot straight in — no new dependencies,
no new API routes, no changes to `globals.css` (already correct).

---

## Files

| File | Replaces | Key changes |
|------|----------|-------------|
| `scheme-card.tsx` | `src/components/sevasaathi/scheme-card.tsx` | Flat `gov-section` wrapper, left accent-border (gold for rank-1, navy otherwise), `gov-mark` letter-badge, document chips replace inline text, no rounded corners or shadow |
| `intent-chooser.tsx` | `src/components/sevasaathi/intent-chooser.tsx` | `gov-section` tiles with `gov-mark` badge + lucide icon, square `gov-btn` CTA |
| `eligibility-wizard.tsx` | `src/components/sevasaathi/eligibility-wizard.tsx` | `gov-section` / `gov-section-header` chrome, flat segmented progress bar, square buttons, free-text "Other" input on step 3 |
| `hero-live-search.tsx` | `src/components/sevasaathi/hero-live-search.tsx` | All original voice + live-search logic intact, **plus** animated AI-agents stage: 5 official portals tick from Queued → Searching… → Done ✓ while the real `fetchSearchLive` call runs in parallel |

---

## How to install

```bash
cp handoff/src/components/sevasaathi/*.tsx src/components/sevasaathi/
```

That's it — no `npm install`, no config changes.

---

## What the design system already gives you

`src/app/globals.css` is already correct. Every component uses these classes:

| Class | What it does |
|-------|-------------|
| `.gov-section` | Bordered card, `background: var(--card)`, zero border-radius |
| `.gov-section-header` | Muted band with bottom border (section title row) |
| `.gov-btn` | Overrides Tailwind `rounded-*` to `border-radius: 0`, removes shadows |
| `.gov-mark` | Mono letter-badge (e.g. `EDU`, `JOB`, `SCH`) |
| `.tricolor-strip` | 6 px saffron / white / green strip |
| `.gov-masthead` / `.gov-footer` | Navy band |

No new CSS needed.

---

## Agent animation (hero-live-search)

The animation runs **only when there is an actual query** (≥ 3 chars after debounce).
Empty-box Search → instant browse. The 5 agents tick at 600 ms each (3 s total);
the real `fetchSearchLive` runs in parallel and results appear once **both** the
animation finishes and the network call resolves.

---

## Accessibility

- All interactive elements retain `aria-label`, `aria-pressed`, `aria-expanded`, `aria-live`.
- `gov-btn` enforces square corners for focus-ring predictability.
- High-contrast mode (`html[data-contrast="high"]`) works unchanged.
- Reduced-motion media query in `globals.css` kills animations automatically.

---

## What was NOT changed

- `header.tsx` — already matches the design exactly.
- `assistant-widget.tsx` — already functional; visual tweaks (square corners) will
  follow automatically once you add `gov-btn` to its action buttons.
- `globals.css` — no changes needed.
- All API routes, auth, session, and data layers — untouched.
