# CourtReady AU Design System (`design.md`)

Extracted from the current local source (`index.html`, `src/index.css`, `src/site/site.css`) on 2026-12-25. Spacefast team Design System is currently unavailable (`feature_unavailable` for `MadDad2213's Team`); this file serves as the local source of truth until uploaded.

## 1. Visual Direction & Principles

- **Tone:** Calm, trustworthy, high-contrast legal utility. Neutral warm-paper base, navy structure, single amber-terracotta accent.
- **Density:** Functional and compact inside the `/app` workspace; spacious and readable on public landing, guide, and crisis/support pages.
- **Privacy cue:** Zero-upload, offline-first messaging and discreet Quick Exit controls on sensitive pages.

## 2. Color Tokens

Defined in `src/index.css` (`:root` / `[data-theme='light']` and `[data-theme='dark']`).

### Core Surface & Text Tokens

| Token | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--bg` | `#F8F7F4` | `#0D1629` | Page background |
| `--surface` | `#FFFFFF` | `#14213D` | Cards, panels, modals |
| `--surface-alt` | `#F1EFEA` | `#1C2E52` | Inputs, subtle bands, stat boxes |
| `--border` | `#E5E2DC` | `#26385E` | Hairline borders and dividers |
| `--text` | `#1F2937` | `#F8FAFC` | Primary body copy |
| `--text-muted` | `#5B6472` | `#CBD5E1` | Secondary copy, hints, metadata |
| `--heading` | `#14213D` | `#F8FAFC` | Headings and panel titles |
| `--navy` | `#14213D` | `#0F1A30` | Header, sidebar, footer, theme-color |
| `--navy-surface` | `#1C2E52` | `#1C2E52` | Elevated surfaces inside navy chrome |
| `--navy-border` | `#26385E` | `#26385E` | Borders inside navy chrome |
| `--sidebar-text` | `#F8F7F4` | `#F8F7F4` | Primary text on navy chrome |
| `--sidebar-muted` | `#CBD5E1` | `#B8C4D9` | Muted text on navy chrome |

### Brand Accent & Semantic Tokens

| Token | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--accent` | `#D97736` | `#D97736` | Decoration only: borders, dots, progress bars, icons. Never text, or a fill behind white text (3.16:1) |
| `--accent-fill` / `--accent-fill-hover` | `#B45309` / `#92400E` | `#B45309` / `#92400E` | Fills behind white text: primary buttons, active tab, step numbers |
| `--accent-text` / `--accent-text-hover` | `#9A3412` / `#7C2D12` | `#FDBA74` / `#FED7AA` | Links, active chips, help titles, focus rings. Always `#FDBA74` on navy chrome |
| `--control-border` | `#7A8392` | `#8296BD` | Input and select borders (at least 3:1) |
| `--accent-soft` / `--gold-soft` | `#FDF1E8` | `rgba(217, 119, 54, 0.2)` | Soft accent tint |
| `--danger` | `#B91C1C` | `#F87171` | Errors, destructive actions, restricted warnings |
| `.badge-danger` text | `#B91C1C` | `#FCA5A5` | Red badge text; lighter in dark mode so it stays above 4.5:1 on tinted rows |
| `--danger-soft` | `#FEF2F2` | `rgba(248, 113, 113, 0.16)` | Error banner/badge background |
| `--warn` | `#B45309` | `#FBBF24` | Rule 5.08 / Harman warnings |
| `--warn-soft` | `#FFFBEB` | `rgba(251, 191, 36, 0.16)` | Warning banner/badge background |
| `--ok` | `#15803D` | `#4ADE80` | Passing checks, completed steps |
| `--ok-soft` | `#ECFDF5` | `rgba(74, 222, 128, 0.16)` | Success banner/badge background |

### Public Site Contrast Overrides (`.site-shell` in `src/site/site.css`)

| Token | Light | Dark | Usage |
| :--- | :--- | :--- | :--- |
| `--site-accent-text` | `#9A3412` | `#FDBA74` | High-contrast link and label text |
| `--site-accent-text-hover` | `#7C2D12` | `#FED7AA` | Hover link text |
| `--site-btn-primary-bg` | `#B45309` | `#B45309` | Primary CTA button fill |
| `--site-btn-primary-hover` | `#92400E` | `#92400E` | Primary CTA hover |
| `--site-pill-bg` | `#FDF1E8` | `rgba(217, 119, 54, 0.2)` | Badge pill background |
| `--site-pill-border` | `rgba(154, 52, 18, 0.3)` | `rgba(251, 191, 138, 0.45)` | Badge pill border |
| `--site-pill-text` | `#9A3412` | `#FDBA74` | Badge pill text |
| `--site-exit-bg` / `--site-exit-hover` | `#B91C1C` / `#991B1B` | `#B91C1C` / `#991B1B` | Quick Exit button |

### Browser Theme Integration

- `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color" content="#14213D">` in `index.html`.
- `color-scheme: light` on `:root` / `[data-theme='light']`; `color-scheme: dark` on `[data-theme='dark']`.

## 3. Typography

- **Sans stack (`--sans`):** `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`
- **Mono stack (`--mono`):** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (file names, exhibit codes, dates, amounts, stat values)
- **Base body:** `0.9375rem` (15px), `line-height: 1.5`; write every font size in `rem` (or `em`), never `px`. `[data-font='large']` sets the root to `125%`, which scales all text
- **Headings:** `text-wrap: balance`; tight negative tracking (`-0.015em` to `-0.02em`)
- **Numbers:** `.tabular-nums` (`font-variant-numeric: tabular-nums`) for counts, page ranges, phone numbers, dates, and currency (`Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' })`)
- **Copy conventions:** Typographic ellipsis `…` for loading states and placeholders; `en-AU` locale formatting (`Intl.DateTimeFormat('en-AU', ...)`).

## 4. Layout, Spacing & Elevation

- **App shell:** Sticky left sidebar (`264px`) collapsing to drawer at `<= 960px`; sticky topbar; centered `.workspace-content` (`max-width: 1240px`, `padding: 24px 22px 48px`).
- **Public site shell:** Centered `.site-container` (`max-width: 1080px`, `padding: 0 24px`, `16px` at `<= 680px`); sections `48px` vertical padding.
- **Mobile bottom nav:** Shown at `<= 720px` with `env(safe-area-inset-bottom, 0px)` padding and `overflow-x: hidden`.
- **Phone layout (`<= 720px`):** Two-row topbar (secondary actions sit under `More` from `<= 960px`); exhibit table rows become labelled cards; toasts and hints sit above the bottom nav.
- **Breakpoints:** `1020px` (4 -> 2 col matter grid), `960px` (sidebar drawer), `900px` (law/tool grids -> 1/2 col), `820px` (site grids -> 1 col), `720px` (mobile bottom nav), `680px` (stacked site header).
- **Border radius:** `4px` badges, `6px` buttons/inputs/rows, `8px` banners/public buttons/notes, `10px` panels/cards, `12px` modals, `999px` pills/chips.
- **Shadow (`--shadow-sm`):**
  - Light: `0 1px 2px rgba(20, 33, 61, 0.06), 0 1px 3px rgba(20, 33, 61, 0.04)`
  - Dark: `0 1px 3px rgba(0, 0, 0, 0.35)`

## 5. Components & Interaction Rules

- **Buttons:** `.btn` (`btn-primary`, `btn-danger`, `btn-icon`, `btn-pinned`) in `/app`; `.site-btn` (`min-height: 44px`) on public pages. `touch-action: manipulation` on interactive controls.
- **Touch targets:** At `<= 960px` or `pointer: coarse`, `/app` controls are at least 44px (links inside sentences exempt) and fields use at least 16px text. Wider mouse layouts stay compact.
- **Panels & Cards:** `.panel` (app) and `.site-card` (public) with `1px solid var(--border)` and `--shadow-sm`.
- **Badges:** `.badge` (`ok`, `danger`, `warn`, `accent`, `neutral`) using paired soft background and semantic foreground.
- **Forms:** `.input` and `.select` with `--surface-alt` background and explicit foreground color for Windows dark mode. Every control has a `<label>` or `aria-label`.
- **Show/hide sections:** Less-used actions sit in an inline section opened by a button with `aria-expanded` and `aria-controls` (`.disclosure-btn`, `.disclosure-body`, `.row-more`). They open in the page rather than floating over it, so they never take the first Esc of Quick Exit. Warnings are never placed only inside a closed section.
- **Modals & Drawers:** `.modal-backdrop` / `.modal-card` with `overscroll-behavior: contain`; close icon buttons carry `aria-label="Close"`.
- **Quick Exit in dialogs:** Any dialog that covers the page includes `<DialogQuickExit />` in its header (shown on touch and narrow layouts). Confirmations start focus on Cancel.
- **Icon-only buttons:** Must carry explicit `aria-label` and `aria-hidden="true"` on child Lucide icons.
- **Focus States:**
  - App: `outline: 2px solid var(--accent-text); outline-offset: 1px` on `:focus-visible` (inputs, selects, buttons, `.helptip-btn`).
  - Public site: `outline: 3px solid var(--site-accent-text); outline-offset: 2px` (`#FDBA74` on navy header/hero/footer).
- **Skip Link & Scroll Offset:** `.site-skip-link` targets `#main-content`; `scroll-padding-top: 88px` on `html`, `scroll-margin-top: 88px` (app) and `84px` (public site) on anchored controls/sections.
- **Motion:** Transitions list explicit properties (never `transition: all`). Both `src/index.css` and `src/site/site.css` disable animations/transitions under `@media (prefers-reduced-motion: reduce)`.
- **Overscroll:** `overscroll-behavior: none` applied to `html` inside `@media (pointer: fine)` only, keeping pull-to-refresh on touch devices.

## 6. Assets

- `public/favicon.svg` — app favicon (navy/amber mark)
- `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` — app icons drawn from `favicon.svg`; remake them if the mark changes
- `public/og-image.png` — 1200x630 image shown when a link is shared
- `src/assets/hero.png` — local hero artwork
- Icons: `lucide-react` (inline SVG, `aria-hidden="true"` when decorative)
