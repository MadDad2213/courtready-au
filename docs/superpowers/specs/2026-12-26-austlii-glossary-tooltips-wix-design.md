# Design: AustLII Section Links, Glossary Tooltips & Wix Hosting Move

**Date:** 2026-12-26
**Size:** Small change
**Target Site:** Wix Headless — `CourtReady AU — Court` (`25063248-f693-4cf8-abae-74f819c8d9fb`, `https://headless-dhoexujkeep-jaycelitchfield-140f.wix-site-host.com/`)

## Intent & Why
Replace generic Act-level `legislation.gov.au` links with direct, verifiable AustLII links so users jump straight to the cited section, make the 6 plain-English glossary terms interactive with hover/tap tooltips without altering layout, turn the helpline numbers into tappable `tel:` links, and deploy the updated `dist/` build to the Wix site going forward.

## Goals
1. Replace `officialUrl` entries in `src/lawReference.ts` with verified AustLII section/Act URLs for all Commonwealth and state/territory entries **except Queensland (QLD)**.
2. Add optional `officialLabel` on legislation entries (e.g. `"View s 114Q on AustLII"`) and update `src/LawLibraryTab.tsx` to render `target="_blank" rel="noopener"`.
3. Enhance `src/HelpTip.tsx` and its CSS for desktop hover + mobile tap-to-toggle, positioned above the term: white background, subtle drop shadow, 12–14 px body text, max-width 280 px, 8 px border-radius, ~150 ms fade-in animation.
4. Update `src/PrepModeTab.tsx` so the 6 glossary terms (`Interlocutory / Interim`, `Jurat`, `Ex parte`, `Conduct money`, `ICL`, `Harman undertaking`) render in their exact existing order as bold term + circular muted grey `?` icon tooltip.
5. Convert the 3 helpline phone numbers (`1800 050 321`, `1800 737 732`, `13 11 14`) into tappable `tel:` links with **no tooltips**, and link `Legal Aid Commissions` to `/support`.
6. Build `dist/` and upload/deploy to Wix Headless (`CourtReady AU — Court`).

## Non-Goals
- Do not modify Queensland (`QLD`) legislation URLs (keep `legislation.qld.gov.au`).
- Do not reorder, rename, or redesign the glossary or support list layout.
- Do not add `@wix/design-system` or change existing CourtReady AU design tokens.
- Do not add backend/server uploads or break the 100% client-side privacy invariant.

## Anti-Goals
- Do not invent or guess unverified AustLII URLs — verify exact section/Act slugs before writing them.
- Do not put tooltips on helpline numbers.
- Do not create a broken `tel:` link for `Legal Aid Commissions` (`State-based`).

## Constraints
- Preserve `prefers-reduced-motion: reduce` support and explicit CSS transition properties (no `transition: all`).
- Keep `npm run lint`, `npm test`, and `npm run build` passing.
- Preserve accessibility (`aria-label`, `aria-expanded`, `aria-controls`, `role="tooltip"`, `Escape` to close, click-outside to close).

## Approaches
- **Option A — Reuse `HelpTip` + explicit verified AustLII URLs (Selected):** Smallest diff, reuses existing `src/HelpTip.tsx`, keeps every AustLII URL explicit and verifiable, and avoids duplicating components.
- **Option B — New `GlossaryTooltip` + runtime URL builder (Rejected):** AustLII URL slugs are not uniform across Acts/states (e.g. `fla1975114`), making generated URLs fragile, and a second tooltip component duplicates `HelpTip`.

## Decided Implementation
- `src/lawReference.ts`: Explicit verified AustLII URLs for Cth (`FLA 1975`, `FCFCOA Rules 2021`, `Evidence Act 1995`) and SA/NSW/VIC/WA/TAS/NT/ACT entries; QLD unchanged. `fla-s114q` uses `https://www.austlii.edu.au/cgi-bin/viewdoc/au/legis/cth/consol_act/fla1975114/s114q.html` with label `"View s 114Q on AustLII"`.
- `src/LawLibraryTab.tsx`: Render `entry.officialLabel || 'Open Official Legislation'` with `target="_blank" rel="noopener"`.
- `src/HelpTip.tsx` + `src/index.css`: Hover/focus on desktop + tap-to-toggle on mobile, popover positioned above the term, white background, subtle drop shadow, 12–14 px text, max-width 280 px, 8 px radius, 150 ms opacity/transform fade-in.
- `src/PrepModeTab.tsx`: Keep exact term order and layout; bold term + `<HelpTip>`; `tel:` links for the 3 helpline numbers; `/support` link for Legal Aid Commissions.
- Deploy: Upload rebuilt `dist/` to Wix site `25063248-f693-4cf8-abae-74f819c8d9fb`.

## Left to the Builder
- Exact wording of `officialLabel` on non-`s 114Q` entries (`"View s 60CC on AustLII"`, `"View on AustLII"`, etc.).
- Checking whether Wix Headless upload requires a specific file bundle/endpoint flow via `wix_mcp` `UploadHeadlessWebsiteFiles`.
- Unit tests verifying AustLII links, absence of QLD URL changes, and `tel:` formatting.
