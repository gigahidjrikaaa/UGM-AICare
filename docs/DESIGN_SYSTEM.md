# UGM-AICare Design System — Low-Arousal Editorial Sanctuary

This document is the single source of truth for building UI in UGM-AICare. Every human engineer and AI coding agent must follow these tokens, surface rules, micro-interaction contracts, and copy guardrails.

---

## 1. Aesthetic North Star

UGM-AICare is a student mental-health companion and campus counseling bridge built at DTETI Fakultas Teknik, Universitas Gadjah Mada. Students often open it late at night under stress, so the interface follows a **Low-Arousal Editorial Sanctuary** aesthetic:

- **Matte midnight navy grounds** instead of glowing glass, heavy blur, or neon gradients.
- **Muted mineral semantic accents** tuned for high contrast (WCAG AAA on `#04112E`) without visual panic.
- **Generous breathing room** with strict hairline dividers (`white/10`) and equal container rails (`max-w-6xl`).
- **Predictable, quiet motion** — fast ease-out feedback on direct user interaction, slow parasympathetic ambient motion behind the page, and zero startling bounces or scroll fade-ins.

### 60 / 30 / 10 Visual Budget
- **60% Midnight Navy Grounds:** `#001D58` canvas, `#021029` deep wells, `#04112E` matte cards, `#071A42` inputs.
- **30% Neutral Ink & Hairlines:** `#F8FAFC` headings, `#EFE6D5` Warm Parchment (optional long-form reading comfort), `slate-300` / `slate-400` body & metadata, `rgba(255,255,255,0.10)` dividers.
- **10% Brand Gold + 3 Mineral Semantic Accents:** Use at most one or two accents per card. Never stack all four accents in one small component.

---

## 2. Color Tokens & Semantic Rules

Canonical source files:
- CSS variables: `frontend/src/app/globals.css` (`:root` + `@theme inline`)
- Tailwind config: `frontend/tailwind.config.js` (`theme.extend.colors.sanctuary` and `ugm.*`)
- TypeScript constants & class recipes: `frontend/src/lib/designSystem.ts`

### Grounds & Ink

| Token | Hex | CSS Var | Role |
|---|---|---|---|
| Canvas | `#001D58` | `--surface-canvas` | Page background underneath `AmbientParticleLayer`. |
| Deep Well | `#021029` | `--surface-deep` | Recessed chrome bars, mood charts, inner panels. |
| Card Surface | `#04112E` | `--surface-card` | Primary matte card (`bg-[#04112E]/90`). |
| Input Surface | `#071A42` | `--surface-input` | Text inputs, selects, inactive segmented tabs. |
| Primary Ink | `#F8FAFC` | `--ink-primary` | Headings and high-priority labels. |
| Warm Parchment | `#EFE6D5` | `--ink-parchment` | Optional warm off-white ink for long-form chat or journal reading comfort (~14.6:1 on `#04112E`). |
| Secondary Ink | `#CBD5E1` | `--ink-secondary` | Body prose (`slate-300`). |
| Muted Ink | `#94A3B8` | `--ink-muted` | Helper text, timestamps, metadata (`slate-400`). |
| Hairline Border | `rgba(255,255,255,0.10)` | `--border-hairline` | Card frames, section dividers, accordion rules. |

### Brand & 3 Mineral Semantic Accents

| Name | Hex | Tint / Border Recipe | Contrast on `#04112E` | Strict Semantic Job |
|---|---|---|---|---|
| **UGM Gold** | `#FFCA40` (hover `#FFD770`, dark ink `#000B1F`) | `bg-[#FFCA40]/12 border-[#FFCA40]/30 text-[#FFCA40]` | ~11.8:1 (AAA) | Primary CTAs, active tabs, keyboard `FOCUS_RING`, and single hero/closing top hairline. |
| **Eucalyptus Sage** | `#6EC4A7` | `bg-[#6EC4A7]/12 border-[#6EC4A7]/30 text-[#6EC4A7]` | ~9.2:1 (AAA) | Grounding & 4-7-8 breathing, Aika online presence dot, verified/encrypted privacy badge, rested mood bars, password-rule checkmarks, form success banners. |
| **Warm Terracotta** | `#E88D72` | `bg-[#E88D72]/13 border-[#E88D72]/32 text-[#E88D72]` (banner text `#F7C6B6`) | ~7.6:1 (AAA) | Crisis hotline cues (`112`, `SEJIWA 119`, `Crisis Centre UGM`), strained mood bars, gentle form error banners, high-priority counselor triage. |
| **Mist Sky** | `#8BB8E8` | `bg-[#8BB8E8]/12 border-[#8BB8E8]/28 text-[#8BB8E8]` | ~9.0:1 (AAA) | Reflection & journaling tags, steady mood bars, opt-in privacy metadata, interactive tool pills, secondary ambient canvas currents. |

### Forbidden Color Patterns
- **Never** use Tailwind `purple-*`, `violet-*`, `fuchsia-*`, or `indigo-*` shades (enforced by `frontend/src/lib/uiuxGuard.test.ts`).
- **Never** use legacy `aurora-pink` (`#FF75D1`), `aurora-purple` (`#C175FF`), or `aurora-cyan` (`#75FFEE`) in new UI (kept in `tailwind.config.js` solely for legacy CareQuest/StatBar compatibility).
- **Never** use raw harsh red (`bg-red-500`, `text-red-400`) for student-facing mental-health errors or crisis prompts; use Warm Terracotta (`#E88D72`).
- **Never** use `bg-clip-text` gradient text (enforced by `uiuxGuard.test.ts`).

---

## 3. Surfaces, Radii & Layout Grid

- **Equal Horizontal Rails:** Use `SANCTUARY_LAYOUT.container` (`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8`) across Header, page sections, and Footer so left and right edges stay locked pixel-for-pixel.
- **Anchor Offsets:** Every hash-linked section (`#id`) under the fixed header must include `scroll-mt-20`.
- **3-Step Radius Scale:**
  - Outer frames/cards: `rounded-2xl`
  - Buttons, tabs, inputs, alerts, inner wells: `rounded-xl`
  - Badges, icon containers, micro-tags: `rounded-lg`
- **No Nested Heavy Borders:** Place soft borderless wells (`SANCTUARY_SURFACES.well` = `rounded-xl bg-[#021029]/70`) or `divide-y divide-white/10` hairline rows inside a `SanctuaryCard`. Avoid putting bordered cards inside bordered cards inside bordered cards.
- **Top Gold Hairline Restraint:** Reserve `SANCTUARY_SURFACES.topGoldHairline` (`accentTop` on `SanctuaryCard`) for at most the primary focal card per view (e.g. Hero workspace, Auth card, Closing band) — never on every card in a grid.

---

## 4. Typography, Hierarchy & Copy Craft

- **Typeface:** `Plus Jakarta Sans` (`--font-jakarta`) for UI and headings; monospace (`--font-geist-mono`) with `tabular-nums` for phone numbers, indices, counters, and timestamps.
- **Heading Outline:** Strict sequential nesting (`h1` -> `h2` -> `h3`). One `<h1>` per page. Do not skip heading levels to shrink text size.
- **Reading Comfort:** Body text `16px` (`text-base`) or `14px` (`text-sm`) with `leading-relaxed` (`1.5–1.65`). Keep prose blocks under ~68 characters per line.
- **No Unnecessary Kickers or Fake Numbers:** Do not stack uppercase eyebrow labels above every heading or number parallel non-sequential items (`01`–`03` on tabs that can be read in any order). Reserve numbers strictly for genuine sequences (e.g. multi-step referral flow, breathing steps `1.` `2.` `3.`).
- **Bilingual Parity (`id` / `en`):** Store user-facing copy in `frontend/src/i18n/dictionaries/*.ts` with 100% matching keys between `en` and `id` (enforced by `I18nProvider.test.tsx`). Use natural campus Indonesian (`kamu`, `dosbing`, `revisi skripsi`, `konselor GMC`), verb + object button labels (`Buka chat Aika`, `Lihat kontak UGM`), and zero captions under product visuals.
- **Emergency Contacts:** Always import hotlines from `frontend/src/lib/crisisContacts.ts` (`112`, `SEJIWA 119 ext. 8` with `tel:119`, `Crisis Centre UGM 0851-0111-0800`). Never hardcode or drift hotline digits.

---

## 5. Micro-Interactions & Motion Specification

### Core Principles
1. **Calm & Physics-Free:** One easing curve across the entire app: `cubic-bezier(0.23, 1, 0.32, 1)` (`SANCTUARY_EASING`). No bouncy springs, no overshoot, no elastic wobble.
2. **GPU-Composited Properties Only:** Animate `transform`, `opacity`, `color`, `background-color`, `border-color`, `box-shadow`, or `grid-template-rows` (for accordions).
   - **BANNED:** `transition-all` (enforced by `uiuxGuard.test.ts`).
   - **BANNED:** animating `width`, `height`, `padding`, or `margin`. Use `scaleX` (`origin-left`) for progress bars.
3. **Fine-Pointer Hover Guard:** Wrap hover color/lift states inside `[@media(hover:hover)_and_(pointer:fine)]:hover:...` so touch devices never suffer sticky hover artifacts.
4. **Reduced Motion Is Mandatory:** Every CSS transition includes `motion-reduce:transition-none`, Framer Motion respects `<MotionConfig reducedMotion="user">` and `useReducedMotion()`, and the ambient canvas freezes to a static equilibrium frame (`t = 4.2s`) with zero `requestAnimationFrame` loops.

### Timing Tiers

| Tier | Duration | Curve | Used For |
|---|---|---|---|
| Control feedback | `150ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Buttons, links, tabs, switches, checkboxes. |
| Surface & input state | `200ms–220ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Input focus rings, accordion expand/collapse, modal enter/exit, alert appearance. |
| Hero load entrance | `350ms` (`stagger 70ms`) | `cubic-bezier(0.23, 1, 0.32, 1)` | Single above-the-fold entrance (`y: 10 -> 0`, `opacity: 0 -> 1`). Never repeat on below-the-fold scroll. |
| Ambient canvas | `18s–42s` cycles | Continuous sine / Lissajous | `ParticleBackground` ("Balairung Night Sanctuary") behind approved routes. |

### Per-Component Micro-Interaction Contract

| Component | Resting | Hover (fine pointer) | Active / Focus | Motion / State |
|---|---|---|---|---|
| **Primary Button** (`#FFCA40`) | Solid `#FFCA40`, `#000B1F` ink, subtle shadow | `bg-[#FFD770]` | `active:scale-[0.97]`, `FOCUS_RING` | `150ms` color + transform. Spinner inside button when loading (`min-w` steady). |
| **Secondary / Ghost Button** | Hairline `border-white/20` or transparent | `border-white/35 bg-white/[0.05]` | `active:scale-[0.97]`, `FOCUS_RING` | `150ms` border + bg + transform. |
| **Linked Card / Crisis Row** | `bg-[#021029]/85 border-white/[0.08]` | `hover:-translate-y-0.5` + accent border (`#E88D72/50` for crisis, `white/25` neutral) | `active:scale-[0.98]`, `FOCUS_RING` | `150ms–220ms` transform + border. |
| **Input / Select** | `bg-[#071A42]/90 border-white/12` | `hover:border-white/25` | `focus:border-[#FFCA40] focus:ring-2 focus:ring-[#FFCA40]/25` | `200ms` border + shadow; left icon shifts from `white/40` to `#FFCA40` via `group-focus-within`. |
| **Switch (`role="switch"`)** | Track `bg-white/10`, thumb `slate-300` | Border brightens gently | `FOCUS_RING` | Thumb translates `translate-x-0` <-> `translate-x-5` (`150ms`); track flips to `#FFCA40`. |
| **Tabs (`role="tablist"`)** | Active `border-l-2 border-[#FFCA40]` or pill tint | Subtle `bg-white/[0.015]` | Roving `tabIndex` + Arrow/Home/End keys + `FOCUS_RING` | Instant user-driven swap. Never auto-advance tabs on a timer. |
| **Accordion (`Disclosure`)** | Hairline `divide-y`, collapsed `grid-rows-[0fr]` | Title brightens to white | `FOCUS_RING` | `200ms` `grid-template-rows, opacity` + caret `rotate-180`. |
| **Progress Bar** | `h-1 bg-white/10 rounded-full` | — | `role="progressbar"` with `aria-valuenow` | GPU `scaleX(progress)` with `origin-left` (`350ms`). Never animate `width`. |
| **Alerts & Banners** | `SanctuaryAlert` (`terracotta` / `sage` / `mist`) | — | `role="alert"` (`terracotta`), `role="status"` (`sage`/`mist`) | Optional `y: -6 -> 0` + `opacity: 0 -> 1` in `200ms`. |
| **Modals / Dialogs** | `AccessibleDialog` | — | Focus trapped, Escape closes | `opacity` + subtle scale (`0.98 -> 1`), `200ms`. |

### Ambient Canvas Presets (`AmbientParticleLayer`)
Managed centrally in `frontend/src/components/ui/AmbientParticleLayer.tsx`:
- **`sanctuary`**: Landing `/` and CareQuest (atmospheric washes + silk currents + observatory arcs + 3-depth lanterns + fine-pointer halo & ripple pool).
- **`calm`**: Auth (`/signin*`, `/signup`, `/forgot-password`, `/reset-password`), `/onboarding`, `/dashboard`, `/quests`, `/profile*`, staff login pages (2 washes + 2 currents + 1 arc + lanterns + halo, no ripples).
- **`whisper`**: `/aika*`, `/journaling`, `/appointments*`, `/counselors/*`, `/proof`, `/survey`, `/about*`, `/terms` (ultra-faint washes + sparse slow lanterns only — zero ribbons, arcs, or pointer wake so vulnerable writing stays distraction-free).
- **Excluded (`null`)**: Protected admin/counselor operational dashboards and clinical routes (zero canvas, zero rAF).

### Forbidden Motion Patterns
- Scroll-triggered fade-and-rise reveals on every section or card below the fold.
- Auto-rotating tip carousels or timed tabs behind forms or prose.
- Spring/bounce easing on ordinary controls.
- Animating layout properties (`width`, `height`, `top`, `left`, `margin`, `padding`).
- Hover zoom/tilt on static non-interactive images.

---

## 6. Reusable Primitives & Import Map

Prefer existing shared primitives before writing raw Tailwind classes:

| Need | Import |
|---|---|
| Colors, layout rails, motion & control classes | `import { SANCTUARY_COLORS, SANCTUARY_LAYOUT, SANCTUARY_MOTION, SANCTUARY_SURFACES, SANCTUARY_CONTROLS, SANCTUARY_EASING, FOCUS_RING } from '@/lib/designSystem'` |
| Matte card, semantic badge, accessible alert, button | `import { SanctuaryCard, SanctuaryBadge, SanctuaryAlert, SanctuaryButton } from '@/components/ui/SanctuaryPrimitives'` |
| Accessible modal/dialog | `import { AccessibleDialog } from '@/components/ui/AccessibleDialog'` (named export) |
| Keyboard focus ring alone | `import { FOCUS_RING } from '@/components/ui/a11y'` |
| Emergency & GMC UGM contacts | `import { EMERGENCY_DISPATCH, SEJIWA, UGM_CRISIS_CENTER, UGM_GMC, IMMEDIATE_HELP_CONTACTS } from '@/lib/crisisContacts'` |
| Auth input/button classes & shell | `@/components/auth/authStyles`, `@/components/auth/AuthShell`, `@/components/auth/AuthUgmGoogleButton` |
| Brand line-art glyphs | `@/components/landing/CustomGlyphs` |
| Standard icons | `@/icons` |
| Bilingual translation hook | `import { useI18n } from '@/i18n/I18nProvider'` |

---

## 7. Pre-Ship Checklist for AI Agents

Before opening a PR that touches any UI file:
1. Only `sanctuary` / `ugm` tokens (or exact hexes in `SANCTUARY_COLORS`) are used — zero purple/violet/indigo/fuchsia Tailwind shades, zero `aurora-*` neon in new code.
2. Zero `transition-all`, zero `bg-clip-text`, zero client `INTERNAL_API_URL`.
3. Every interactive control uses `FOCUS_RING`, `min-h-10`/`min-h-11`/`min-h-12` tap targets, fine-pointer hover guard, and `motion-reduce:transition-none`.
4. Alerts use Warm Terracotta (`role="alert"`) or Eucalyptus Sage/Mist Sky (`role="status"`).
5. All user-facing text goes through `useI18n()` with 100% `en`/`id` key parity.
6. Every `.ts`/`.tsx` file stays `<= 400` lines.
7. Run inside `frontend/` (PowerShell — use `;`, never `&&`):
   - `npm test` (runs Vitest including `uiuxGuard.test.ts`, `I18nProvider.test.tsx`, `designSystem.test.tsx`)
   - `.\node_modules\.bin\eslint.cmd <changed-files>`
   - `npx tsc --noEmit`
   - `npm run build`
