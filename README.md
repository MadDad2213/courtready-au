# CourtReady AU

A free, offline-first **Australian family law court bundle and annexure builder** designed to run 100% on your own device with zero uploads.

> **Live App:** <https://courtready-au.pages.dev/>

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
- **`/privacy`**: Public privacy policy.
- **Offline PWA**: Configured via `vite-plugin-pwa` so visitors can install CourtReady AU on desktop or mobile and export bundles with Wi-Fi off.

---

## Deploying to Cloudflare Pages

Every push to `main` builds and publishes the site through `.github/workflows/cloudflare-pages.yml`. To set it up:

1. Create a **Cloudflare Pages** project named `courtready-au` using **Direct Upload**, with `main` as the production branch (enter `main` if Wrangler asks). Do not also connect it to the GitHub repository, or each push would deploy twice.
2. Add `CLOUDFLARE_API_TOKEN` (with Cloudflare Pages edit permission) and `CLOUDFLARE_ACCOUNT_ID` as GitHub Actions repository secrets.
3. If the site moves to a differently named Pages project, change `--project-name` in `.github/workflows/cloudflare-pages.yml`. For any new address, replace `courtready-au.pages.dev` in:
   - `index.html`
   - `public/robots.txt`
   - `public/sitemap.xml`
   - `scripts/prerender-seo.mjs`
   - `README.md`

---

## Suggested GitHub Topics

`australia` · `family-law` · `fcfcoa` · `comcourts` · `pdf` · `privacy` · `local-first` · `react` · `typescript`
