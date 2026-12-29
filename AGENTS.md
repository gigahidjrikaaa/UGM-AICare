# AGENTS.md — UGM-AICare Engineering & Design Guidelines

This repository is **UGM-AICare**, an AI mental-health companion (`Aika`) and opt-in campus counseling bridge built at DTETI Fakultas Teknik, Universitas Gadjah Mada.

## Mandatory Frontend Design System

Before creating or editing ANY UI component, page, or stylesheet, read **`docs/DESIGN_SYSTEM.md`** and reuse the canonical tokens and primitives:

- **Theme:** **Low-Arousal Editorial Sanctuary** (60% matte midnight navy, 30% neutral ink & hairlines, 10% brand gold + 3 muted mineral accents).
- **Canonical Palette (`@/lib/designSystem` -> `SANCTUARY_COLORS`):**
  - Grounds: Canvas `#001D58`, Deep Well `#021029`, Card `#04112E`, Input `#071A42`.
  - Brand Gold: `#FFCA40` (hover `#FFD770`, dark ink `#000B1F`) — primary CTAs, active states, focus rings.
  - **Eucalyptus Sage `#6EC4A7`** — grounding/breathing, online status dot, encrypted/verified privacy badges, rested mood, success states.
  - **Warm Terracotta `#E88D72`** — crisis cues (`112`, `SEJIWA 119`, `Crisis Centre UGM`), strained mood, gentle form errors (`role="alert"`).
  - **Mist Sky `#8BB8E8`** — reflection/journaling tags, steady mood, opt-in metadata, secondary canvas accents.
  - **Warm Parchment `#EFE6D5`** — optional warm off-white ink for long-form chat/journal reading comfort.
- **Reusable Primitives (use these first):**
  - `@/lib/designSystem` (`SANCTUARY_COLORS`, `SANCTUARY_LAYOUT`, `SANCTUARY_MOTION`, `SANCTUARY_SURFACES`, `SANCTUARY_CONTROLS`, `SANCTUARY_EASING`, `FOCUS_RING`)
  - `@/components/ui/SanctuaryPrimitives` (`SanctuaryCard`, `SanctuaryBadge`, `SanctuaryAlert`, `SanctuaryButton`)
  - `@/components/ui/AccessibleDialog` (named export `{ AccessibleDialog }`)
  - `@/lib/crisisContacts` (single source of truth for `112`, `SEJIWA 119 ext. 8`, `Crisis Centre UGM`, `GMC UGM` — never hardcode numbers)
- **Micro-Interactions & Motion Rules:**
  - Single easing curve: `cubic-bezier(0.23, 1, 0.32, 1)`.
  - Durations: `150ms` controls, `200–220ms` surfaces/inputs/accordions, `350ms` single Hero load entrance.
  - GPU-only properties (`transform`, `opacity`, color/border/shadow, `grid-template-rows`). **Never** use `transition-all` or animate `width`/`height`/`padding`/`margin` (use `scaleX` for progress bars).
  - Guard hover styles with `[@media(hover:hover)_and_(pointer:fine)]:hover:...`, add `active:scale-[0.97]` on buttons, always include `motion-reduce:transition-none` and `FOCUS_RING`.
  - No scroll-triggered fade-ins on below-the-fold cards, no auto-rotating tip carousels, no bounce/spring easing on standard controls.
- **Hard Bans (enforced by `frontend/src/lib/uiuxGuard.test.ts`):**
  - Zero `purple-*`, `violet-*`, `fuchsia-*`, `indigo-*` Tailwind shades.
  - Zero legacy `aurora-pink` / `aurora-purple` / `aurora-cyan` in new UI.
  - Zero `bg-clip-text`.
  - Zero `transition-all`.
  - Zero `INTERNAL_API_URL` inside `'use client'` files.
- **Copy & i18n:**
  - Use `useI18n()` with **100% matching keys** in `frontend/src/i18n/dictionaries/*` (`I18nProvider.test.tsx` enforces parity).
  - Natural campus Indonesian (`kamu`, `revisi skripsi`, `konselor GMC`), verb + object buttons, zero captions under UI mocks, zero two-fragment AI headline tics.

## Repository Rules

- **File size limit:** Keep every `.ts` / `.tsx` file under `frontend/src/` at **`<= 400` lines**.
- **Frozen directory:** Never modify `backend/research_evaluation/`.
- **TypeScript:** Zero `any` types.
- **Git workflow:** Always ship changes to `main` via feature branch -> GitHub PR -> squash merge. Never push directly to `main`.
- **Verification commands** (run inside `frontend/`; on Windows PowerShell use `;`, never `&&`):
  - `npm test`
  - `.\node_modules\.bin\eslint.cmd <changed-files>`
  - `npx tsc --noEmit`
  - `npm run build`
