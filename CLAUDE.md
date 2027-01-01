# CLAUDE.md

Guidance for Claude Code working in `courtready-au`.

## Project Overview
CourtReady AU is a free, offline-first, zero-upload Australian family law court bundle and annexure builder (FCFCOA / ComCourts).
- **Not legal advice:** Never present the tool as legal advice or affiliated with the Federal Circuit and Family Court of Australia (FCFCOA) or any court.
- **Privacy invariant:** All PDF merging, splitting (`<= 30 MB` ComCourts parts), pagination, bookmarking, redaction, PII detection, and backups must stay 100% client-side in the browser / IndexedDB. Do not add analytics, tracking, or server uploads.
- **Safety invariant:** Preserve Quick Exit controls (`src/safety.ts`) and crisis/support disclaimers on sensitive pages.

## Stack
- React 19, TypeScript, Vite 8, Tailwind CSS v4, `vite-plugin-pwa`
- Client-side data/docs: `dexie` (IndexedDB), `pdf-lib`, `pdfjs-dist`, `jszip`, `lucide-react`
- Optional auth: `@auth0/auth0-react` (`src/auth/signInProvider.ts`)
- Desktop shell: `src-tauri/`
- Tests & lint: `vitest` (`vitest run`), `oxlint`

## Commands
```bash
npm run dev      # Vite dev server
npm run lint     # oxlint
npm test         # vitest run
npm run build    # tsc -b && vite build && node scripts/prerender-seo.mjs
npm run preview  # Preview dist/ locally
```
Note: `npm run build` runs TypeScript checking (`tsc -b`), the Vite bundle build, and SEO prerendering.

## Key Paths
- **Public site:** `src/site/` (`SiteRouter.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`, `router.ts`, `navTabs.ts`, `site.css`) and `src/pages/` (`LandingPage.tsx`, `GuidesPage.tsx`, `guidesData.ts`, `StartPage.tsx`, `startData.ts` (court lodging steps: check against the court's site and update `lastReviewed` when edited), `SupportDirectoryPage.tsx`).
- **Workspace (`/app`):** `src/App.tsx` and feature tabs/modals (`PortalTab.tsx`, `ChronologyTab.tsx`, `CrossRefTab.tsx`, `LedgerTab.tsx`, `PrepModeTab.tsx`, `RemindersTab.tsx`, `SearchTab.tsx`, `LawLibraryTab.tsx`, `TroubleshootTab.tsx`, `RedactionModal.tsx`, `PreviewModal.tsx`, `IntegrityModal.tsx`).
- **Core engines:** `src/db.ts`, `src/pdfBuilder.ts`, `src/portalChecks.ts`, `src/piiDetector.ts`, `src/integrity.ts`, `src/encryptedBackup.ts`, `src/converters.ts`, `src/searchIndex.ts`, `src/annexureCsv.ts`, `src/safety.ts`, `src/lawReference.ts`.
- **Support directory data:** `src/data/supportDirectory.ts`.
- **Tests:** `src/courtready.test.ts`, `src/features.test.ts`, `src/site/router.test.ts`.
- **SEO & deploy config:** `scripts/prerender-seo.mjs`, `index.html`, `public/robots.txt`, `public/sitemap.xml`.

## Design System & Accessibility
- Local source of truth: `design.md` (tokens defined in `src/index.css` and `src/site/site.css`).
- Calm, high-contrast legal utility: warm-paper `#F8F7F4` / navy `#14213D` / amber-terracotta `#D97736` (dark theme `#0D1629`).
- Format dates and AUD currency with `en-AU` locale (`Intl.DateTimeFormat`, `Intl.NumberFormat`). Use `.tabular-nums` for counts, dates, page ranges, phone numbers, and amounts.
- Every form control needs a `<label>` or `aria-label`; icon-only buttons need `aria-label` with `aria-hidden="true"` on Lucide icons.
- List explicit CSS transition properties (never `transition: all`) and keep `prefers-reduced-motion: reduce` support intact.

## UI Work
- Reuse existing components and design tokens. Name the files you'll reuse before editing; don't create new versions of existing components.
- Every screen has one main job. Make that action the most visible thing on the screen; everything else is quieter. Quick Exit always stays easy to find.
- Design every state: empty, loading, error, long text, many items, small screens.
- Show state in words, not only color ("Overdue", not just a red dot).
- When a layout decision is unclear and UXKIN is connected, look up real references first and say which ones you used. `design.md` still takes priority.
- Done means: rendered, checked at 390px and 1440px wide, usable by keyboard.

## Conventions
- Keep `src/site/router.ts` and `scripts/prerender-seo.mjs` aligned when adding or renaming public routes.
- The site address `courtready-au.pages.dev` is set in `index.html`, `public/robots.txt`, `public/sitemap.xml`, `scripts/prerender-seo.mjs`, and `README.md`; change all five together.
- Use Conventional Commits (`feat:`, `fix:`, `chore:`).
- Run `npm run lint`, `npm test`, and `npm run build` before reporting completion.
