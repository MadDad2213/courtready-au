# CourtReady AU

A free, offline-first **Australian family law court bundle and annexure builder** designed to run 100% on your own device with zero uploads.

> **Live App (Placeholder):** `https://YOUR-DOMAIN.pages.dev/`  
> *(Replace `YOUR-DOMAIN.pages.dev` with your live Cloudflare Pages URL after deploying, and update `public/robots.txt`, `public/sitemap.xml`, and `index.html`.)*

---

## How to Use It

1. **Set Matter Details:** Enter your court name, file number, parties, and bundle title (stored only in your browser's local storage).
2. **Add Your Files:** Drop in PDFs, images, or text documents. Everything stays on your device—nothing is uploaded to a server.
3. **Organise & Label Annexures:** Reorder exhibits, assign annexure codes, build a chronology, or redact sensitive details locally.
4. **Check Portal & Rule 5.08 Readiness:** Run built-in checks for filename rules, page limits, duplicates, and ComCourts file-size limits (e.g. splitting oversized bundles into `<= 30 MB` parts).
5. **Export Your Bundle:** Generate a merged PDF with cover page, Index of Annexures, page numbering, and PDF bookmarks—or export a ZIP archive.

---

## Privacy & Legal Notice

- **100% On-Device — Zero Uploads:** All PDF merging, splitting, pagination, bookmarking, and redaction happen locally in your browser. No accounts, no tracking, and no server storage.
- **Not Legal Advice:** CourtReady AU is a document organisation tool only. It does not provide legal advice and is not affiliated with the Federal Circuit and Family Court of Australia (FCFCOA) or any other court. Always check current court rules and consider speaking with a qualified lawyer or Legal Aid about your situation.

---

## Local Development

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run lint     # Run oxlint
npm run build    # Type-check and build dist/
npm test         # Run Vitest unit tests
npm run preview  # Preview the production build locally
```

---

## Website Structure & Offline PWA

- **`/`**: Public landing page (3-step overview, zero-upload privacy proof, returning-user *Resume My Bundle*, and guide links).
- **`/app`**: Local-first workspace (defaults to Simple View; supports `?tab=<id>` and `?sample=1`).
- **`/guides` & `/guides/<slug>`**: Plain-English guides (ComCourts 30 MB splitting, FCFCOA Rule 5.08 limits, annexure labelling, first-time checklist, Legal Aid vs self-funding).
- **Offline PWA**: Configured via `vite-plugin-pwa` so visitors can install CourtReady AU on desktop or mobile and export bundles with Wi-Fi off.

---

## Deploying to Cloudflare Pages

1. Push this repository to GitHub.
2. Create a new **Cloudflare Pages** project connected to the repository:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. After your first deploy, replace `YOUR-DOMAIN.pages.dev` with your live URL in:
   - `index.html`
   - `public/robots.txt`
   - `public/sitemap.xml`
   - `scripts/prerender-seo.mjs`
   - `README.md`

---

## Suggested GitHub Topics

`australia` · `family-law` · `fcfcoa` · `comcourts` · `pdf` · `privacy` · `local-first` · `react` · `typescript`
