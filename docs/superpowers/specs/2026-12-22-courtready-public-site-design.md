# CourtReady AU — Public Website, Guides & Offline PWA Design

**Date:** 2026-12-22  
**Project:** `C:\Users\Maddi\courtready-au`  
**Status:** Draft (pending builder check & final approval)

## 1. Intent & Why

CourtReady AU is currently a working, 100% local-first court bundle workspace (`src/App.tsx`, 11 tabs, Dexie IndexedDB, `pdf-lib`/`pdfjs-dist` processing) that drops visitors straight into the tool. Self-represented litigants searching at midnight need to:
1. Immediately understand what CourtReady AU does and verify that **nothing is uploaded** (zero-upload privacy, works even with Wi-Fi off).
2. Find plain-English answers to specific Australian family law / ComCourts / FCFCOA Rule 5.08 questions via Google search, and jump straight into the matching tool tab.
3. Install the app cleanly onto desktop or mobile for offline use.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Public Landing Page (`/`)**: Clear headline, **Open App — Free** (`/app`) and **Try with Example Bundle** (`/app?sample=1`) CTAs, a 3-step *How it works* section, a plain-English *100% On-Device / Zero Uploads* trust section (works offline with Wi-Fi off), the anonymous *Why I built this* story, the *Not legal advice / not affiliated with the courts* disclaimer, and links to all guides.
- **Plain-English SEO Guides (`/guides`, `/guides/<slug>`)**: 5 static/SEO-friendly guide pages answering high-intent searches, each with a deep-link CTA into the matching `/app?tab=<tab>` view.
- **Focused Workspace (`/app`)**: Keep `uiMode` defaulting to `'simple'` so newcomers are not overwhelmed; support `?tab=<NavTab>` and `?sample=1` query params.
- **Installable Offline PWA**: Add `vite-plugin-pwa` so users can install CourtReady AU on desktop or mobile and use it offline.
- **Zero-Cost Static Hosting**: Keep the output 100% static for Cloudflare Pages (`dist/` + `public/_redirects`).

### Non-Goals
- No user accounts, authentication, backend server, analytics tracking, or cloud sync.
- No legal advice or court-affiliation claims.
- No breaking changes to existing workspace tabs, Dexie schema (`courtready-au` v4), or PDF/portal logic.

### Anti-Goals
- Generic SaaS marketing bloat (fake testimonials, fake metrics, pricing tables, purple gradients, stock copy).
- Dropping first-time visitors straight into a 11-tab workspace with no context.
- Breaking Tauri desktop mode (Tauri launches should land directly in the workspace `/app`, not a marketing landing page).

## 3. Constraints
- **Stack:** React 19, TypeScript (`~7.0.2`), Vite 8, plain CSS (`src/index.css`, `src/App.css`), `oxlint`, `vitest`.
- **Privacy:** Zero external network calls at runtime; no third-party fonts/CDNs or analytics scripts.
- **Domain Placeholder:** Keep `YOUR-DOMAIN.pages.dev` clearly marked or centralized so it can be replaced in one pass after Cloudflare Pages deployment.
- **Tauri Compatibility:** Detect Tauri runtime (`'__TAURI_INTERNALS__' in window` or `'__TAURI__' in window`) and default to `/app` when running as the desktop app.

## 4. Approaches Considered

1. **Approach A (Selected): Single Vite app + lightweight History API routing + build-time static per-route HTML/meta + `vite-plugin-pwa`**
   - *How:* Wrap `App` in a lightweight router (`/` landing, `/app` workspace, `/guides` index, `/guides/<slug>` guide pages). Add a small post-build Node script (`scripts/prerender-seo.mjs` or Vite plugin) that generates `dist/app/index.html`, `dist/guides/index.html`, and `dist/guides/<slug>/index.html` with unique `<title>`, `<meta name="description">`, OpenGraph, and canonical/JSON-LD tags, plus updates `dist/sitemap.xml`. Configure `vite-plugin-pwa` (`generateSW`) to precache `dist/` for offline use.
   - *Why:* Zero framework migration, single build pipeline for Cloudflare Pages and Tauri, clean URLs with real per-page SEO metadata, and seamless offline PWA precaching.
2. **Approach B: Separate Astro/Next.js site + `/app` Vite SPA**
   - *Rejected:* Adds a second framework/build pipeline, complicates `vite-plugin-pwa` precaching across `/app` and `/guides`, and adds friction for Tauri.
3. **Approach C: Modals/tabs inside the existing workspace**
   - *Rejected:* No dedicated URLs or per-guide `<title>`/`<meta>` tags for Google search, and blurs public site vs. workspace.

## 5. Architecture & Decided Behavior

### Route Map
| Route | View | Deep-Link Target |
| :--- | :--- | :--- |
| `/` | Public Landing Page | `/app` and `/app?sample=1` |
| `/app` | Existing Workspace (`Simple` view default) | Supports `?tab=<NavTab>` and `?sample=1` |
| `/support` | Australian Family Law, Crisis & Support Directory | National + 8 states/territories with Quick Exit |
| `/guides` | Plain-English Guides Directory | `/app` |
| `/guides/split-pdf-30mb-comcourts` | How to Split a PDF Under 30MB for ComCourts | `/app?tab=portal` |
| `/guides/fcfcoa-rule-5-08-limits` | FCFCOA Rule 5.08 Page & Annexure Limits | `/app?tab=portal` |
| `/guides/how-to-label-annexures` | How to Label Annexures | `/app?tab=bundle` |
| `/guides/first-time-self-representing-checklist` | First-Time Representing Yourself Checklist | `/app?tab=prep` |
| `/guides/legal-aid-vs-self-funding` | Legal Aid vs Self-Funding | `/app?tab=ledger` |

Unknown paths fall back gracefully to `/` (or `/app` in Tauri) with a clean navigation bar back to Landing, Guides, and Open App.

### Workspace Deep-Linking (`src/App.tsx`)
- Accept optional initial props (or read `window.location.search` on mount):
  - `?tab=<NavTab>`: validates against the 11 known `NavTab` values and opens that tab; invalid values fall back to `'bundle'`.
  - `?sample=1`: triggers the existing sample bundle loader (`loadSampleBundle` / `createSamplePdfFile`) if the workspace does not already have user-added exhibits (so clicking "Try with Example Bundle" never overwrites a user's real matter).
- Provide a subtle "Back to Home / Guides" link in the workspace header/sidebar so users can return to `/` or `/guides`.

### Public Landing Page (`/`)
- Top nav: Brand logo (`CourtReady AU`), **Guides**, **Open App — Free** (`/app`).
- Hero: Plain-English headline & subheadline, **Open App — Free** (`/app`), **Try with Example Bundle** (`/app?sample=1`), and zero-upload badge.
- 3-Step *How it works*: (1) Add files locally, (2) Organise, label & check Rule 5.08 / 30MB limits, (3) Export merged PDF with index & bookmarks.
- *100% On-Device / Zero Uploads* trust section: Explains IndexedDB local storage, no server, works with Wi-Fi off, and PWA installability.
- *Why I built this*: Adapted from `src/AboutTab.tsx` (anonymous, calm, plain-English).
- *Plain-English Guides* grid: Links to all 5 `/guides/<slug>` pages.
- Footer: *Not legal advice / not affiliated with FCFCOA or any court* disclaimer + links to `/guides` and `/app`.

### Guide Pages (`/guides` & `/guides/<slug>`)
- Content grounded in `src/lawReference.ts` and `src/portalChecks.ts` (Rule 5.08, 30MB ComCourts limit, annexure labelling, hearing prep, costs/Legal Aid context).
- Each guide has: reading summary, practical steps/checklist, `lastReviewed` date, explicit `disclaimer` text ("Not legal advice"), and a clear CTA button linking directly into `/app?tab=<matching-tab>`.
- Unknown `/guides/<slug>` paths render a calm "Guide not found" state with links back to `/guides` and `/app`.

### PWA & Static SEO Build
- `vite-plugin-pwa` with `registerType: 'autoUpdate'`, `manifest` (`name`, `short_name`, `theme_color`, `background_color`, `display: 'standalone'`, `start_url: '/app'`, icons), and Workbox precaching of built assets + `navigateFallback` for offline routing.
- Post-build script generates static HTML files for `/app`, `/guides`, and each `/guides/<slug>` with route-specific `<title>`, `<meta name="description">`, OpenGraph, and JSON-LD, and updates `dist/sitemap.xml`.

## 6. Left to the Builder
- Exact CSS layout, typography scale, and responsive breakpoints (consistent with `src/index.css` / `src/App.css` high-contrast tokens).
- Lightweight History API router implementation (no need to add `react-router-dom` unless desired; a clean `src/router.ts` helper with `popstate` + link interception is zero-dependency and easy to test).
- Exact PWA icon assets (can reuse/export PNGs from `public/favicon.svg` / `public/icons.svg` or SVG + maskable icon setup).
- Unit test organization in `src/` for routing, query-param parsing, guide metadata, and SEO build output.
