import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FolderOpen,
  Lock,
  WifiOff,
} from 'lucide-react';
import { db } from '../db';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';
import { GUIDE_SUMMARIES } from '../site/router';

export function LandingPage() {
  const [savedExhibitCount, setSavedExhibitCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    db.exhibits
      .count()
      .then((count) => {
        if (active) setSavedExhibitCount(count);
      })
      .catch(() => {
        // Ignore IndexedDB unavailability in restricted contexts
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="site-shell">
      <SiteHeader
        subtitle="Offline Family Law Bundle Builder"
        activeRoute="home"
      />

      <main id="main-content" tabIndex={-1}>
        <section className="site-hero">
          <div className="site-container site-hero-inner">
            <div className="site-pill">
              <Lock size={13} aria-hidden="true" /> 100% On-Device · Zero Uploads · Free Forever
            </div>
            <h1>
              Family court paperwork is hard enough. The formatting shouldn't break you.
            </h1>
            <p className="site-hero-lead">
              CourtReady AU helps self-represented Australians organise, label, and export
              proper court bundles — without uploading a single document to any server.
              Free, forever.
            </p>

            <div className="site-hero-actions">
              <SiteLink to="/app" className="site-btn site-btn-primary">
                Open App — Free <ArrowRight size={16} aria-hidden="true" />
              </SiteLink>
              <SiteLink to="/start" className="site-btn site-btn-secondary">
                New to Court? Start Here
              </SiteLink>
              {savedExhibitCount > 0 && (
                <SiteLink to="/app" className="site-btn site-btn-resume">
                  <FolderOpen size={16} aria-hidden="true" />
                  Resume My Bundle ({savedExhibitCount}{' '}
                  {savedExhibitCount === 1 ? 'exhibit' : 'exhibits'})
                </SiteLink>
              )}
            </div>

            <div className="site-firsttimer">
              <SiteLink to="/app?sample=1" className="site-firsttimer-sample">
                Try with an example bundle
              </SiteLink>
              <span className="site-firsttimer-sep" aria-hidden="true">·</span>
              <SiteLink to="/guides/first-time-self-representing-checklist" className="site-firsttimer-guide">
                Read the hearing checklist <ArrowRight size={13} aria-hidden="true" />
              </SiteLink>
            </div>

            <p className="site-hero-note">
              No account. No sign-up. Works in your browser, even offline.
            </p>
          </div>
        </section>

        {/* Who it's for */}
        <section className="site-section site-section-alt">
          <div className="site-container">
            <div className="site-section-head">
              <h2>Built for self-represented litigants</h2>
              <p>If any of these sound familiar, this tool was made for you.</p>
            </div>
            <div className="site-grid-3">
              <article className="site-card">
                <h3>You can't afford a lawyer right now</h3>
                <p>
                  Legal aid has limits. Solicitors are expensive. This tool handles the document
                  formatting so you can put your energy into your case, not the admin.
                </p>
              </article>
              <article className="site-card">
                <h3>Your filing keeps getting knocked back</h3>
                <p>
                  Wrong filename, wrong file size, missing annexure labels — the portal rejects
                  filings for small reasons. The built-in checks catch those before you submit.
                </p>
              </article>
              <article className="site-card">
                <h3>You don't know where to start</h3>
                <p>
                  Simple View walks you through it step by step. Add your files, check the rules,
                  export your bundle. No legal knowledge required to use the tool.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-section-head">
              <h2>How it works</h2>
              <p>Three steps from scattered files to a ComCourts-ready PDF.</p>
            </div>

            <div className="site-grid-3">
              <article className="site-card">
                <span className="site-step-num" aria-hidden="true">1</span>
                <h3>Add your files</h3>
                <p>
                  Drop in PDFs, photos, or documents. Everything stays on your device — nothing
                  leaves your browser.
                </p>
              </article>

              <article className="site-card">
                <span className="site-step-num" aria-hidden="true">2</span>
                <h3>Label and check</h3>
                <p>
                  Assign annexure codes, set dates, reorder exhibits, and run the built-in
                  Rule&nbsp;5.08 and ComCourts portal checks.
                </p>
              </article>

              <article className="site-card">
                <span className="site-step-num" aria-hidden="true">3</span>
                <h3>Export your bundle</h3>
                <p>
                  Generate a merged PDF with cover page, Index of Annexures, page numbers, and
                  bookmarks — automatically split under 30&nbsp;MB if needed.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Privacy + Why this exists */}
        <section className="site-section site-section-alt">
          <div className="site-container">
            <div className="site-grid-2">
              <div className="site-card">
                <div className="site-pill" style={{ marginBottom: 12 }}>
                  <WifiOff size={13} aria-hidden="true" /> Works offline with Wi-Fi off
                </div>
                <h2 style={{ margin: '0 0 10px', fontSize: '1.4667em', color: 'var(--heading)' }}>
                  100% on-device. Zero uploads.
                </h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Your family law documents are sensitive. CourtReady AU runs entirely in your
                  browser — the PDF merger, splitter, redactor, and search index all happen
                  locally on your device.
                </p>
                <ul className="site-proof-list">
                  <li>
                    <CheckCircle2 size={16} aria-hidden="true" className="site-proof-icon" />
                    <span>No backend server, no user accounts, no analytics trackers.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} aria-hidden="true" className="site-proof-icon" />
                    <span>Once loaded, you can turn Wi-Fi off and still export your bundle.</span>
                  </li>
                  <li>
                    <CheckCircle2 size={16} aria-hidden="true" className="site-proof-icon" />
                    <span>Your files are saved only in your browser's local storage.</span>
                  </li>
                </ul>
              </div>

              <div className="site-card site-story">
                <h2 style={{ margin: '0 0 12px', fontSize: '1.4667em', color: 'var(--heading)' }}>
                  Why this exists
                </h2>
                <p>
                  I built this after watching someone go through the Family Court with no lawyer,
                  no money, and no idea that the reason their filing kept getting knocked back was
                  a filename with a space in it.
                </p>
                <p>
                  The legal system is hard to navigate. The paperwork formatting — annexure codes,
                  page numbering, file size limits, portal rules — is a separate problem on top of
                  an already impossible situation. It shouldn't require a law degree or a $400/hour
                  lawyer to get your documents in order.
                </p>
                <p>
                  CourtReady AU handles the fiddly part so you can focus on what actually matters.
                  No accounts. No subscriptions. No uploading sensitive family documents to servers
                  you don't control.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Guides */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-section-head">
              <h2>Plain-English Guides</h2>
              <p>
                Quick answers to common questions — each one links straight into the relevant
                part of the tool.
              </p>
            </div>

            <div className="site-grid-2">
              {GUIDE_SUMMARIES.map((guide) => (
                <article key={guide.slug} className="site-card site-guide-card">
                  <div>
                    <span className="site-guide-meta">{guide.readTime}</span>
                    <h3 style={{ marginTop: 6 }}>{guide.title}</h3>
                    <p>{guide.description}</p>
                  </div>
                  <SiteLink to={`/guides/${guide.slug}`} className="site-guide-link">
                    <BookOpen size={14} aria-hidden="true" /> Read guide{' '}
                    <ArrowRight size={14} aria-hidden="true" />
                  </SiteLink>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Disclaimer */}
        <section className="site-section" style={{ paddingTop: 0 }}>
          <div className="site-container">
            <div className="site-disclaimer-box" role="note">
              <div>
                <strong>Document organisation tool only. Not legal advice. Not affiliated with the courts.</strong>{' '}
                CourtReady AU is not affiliated with the Federal Circuit and Family Court of
                Australia (FCFCOA) or any other court. Always verify current court rules and
                consider speaking with a qualified lawyer or Legal Aid about your situation.
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
