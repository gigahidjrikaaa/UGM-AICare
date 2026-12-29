# GitHub Copilot Instructions — UGM-AICare

Follow **`docs/DESIGN_SYSTEM.md`** and **`AGENTS.md`** for all frontend and UI changes.

## Theme: Low-Arousal Editorial Sanctuary
- **Grounds (60%):** Canvas `#001D58`, Deep `#021029`, Card `#04112E`, Input `#071A42`.
- **Ink & Borders (30%):** `#F8FAFC` headings, `#EFE6D5` parchment (optional long-form comfort), `slate-300`/`slate-400` body, `border-white/10`.
- **Accents (10%):**
  - **UGM Gold** `#FFCA40` (hover `#FFD770`, ink `#000B1F`) — primary CTAs, active tabs, `FOCUS_RING`.
  - **Eucalyptus Sage** `#6EC4A7` — grounding/breathing, online dot, encrypted/verified, rested mood, success.
  - **Warm Terracotta** `#E88D72` — crisis cues (`112`, `SEJIWA 119`, `Crisis Centre UGM`), strained mood, gentle errors.
  - **Mist Sky** `#8BB8E8` — journaling/reflection tags, steady mood, opt-in metadata.

## Reuse First
- `@/lib/designSystem` (`SANCTUARY_COLORS`, `SANCTUARY_LAYOUT`, `SANCTUARY_MOTION`, `SANCTUARY_SURFACES`, `SANCTUARY_CONTROLS`, `FOCUS_RING`)
- `@/components/ui/SanctuaryPrimitives` (`SanctuaryCard`, `SanctuaryBadge`, `SanctuaryAlert`, `SanctuaryButton`)
- `@/lib/crisisContacts` (never hardcode phone numbers)
- `@/components/ui/AccessibleDialog` (named export)

## Micro-Interactions & Bans
- Curve `cubic-bezier(0.23, 1, 0.32, 1)`; `150ms` controls, `200–220ms` surfaces, `350ms` hero load entrance.
- Always wrap hovers in `[@media(hover:hover)_and_(pointer:fine)]:hover:...`, add `active:scale-[0.97]` and `motion-reduce:transition-none`.
- **Banned:** `transition-all`, `bg-clip-text`, `purple|violet|fuchsia|indigo-<shade>`, legacy `aurora-*` neon in new code, `INTERNAL_API_URL` in `'use client'` files, scroll fade-ins on below-the-fold cards, auto-rotating carousels.
- Maintain `<= 400` lines per `.ts`/`.tsx` file, 100% `en`/`id` i18n parity, and PR-only merges to `main`.
