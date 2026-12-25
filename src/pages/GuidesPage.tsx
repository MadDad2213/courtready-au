import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';
import { GUIDE_ARTICLES } from './guidesData';

interface GuidesPageProps {
  slug?: string;
  notFound?: boolean;
}

export function GuidesPage({ slug, notFound = false }: GuidesPageProps) {
  const activeGuide = slug && !notFound ? GUIDE_ARTICLES.find((g) => g.slug === slug) : undefined;

  return (
    <div className="site-shell">
      <SiteHeader subtitle="Plain-English Guides" activeRoute="guides" />

      <main id="main-content" tabIndex={-1} className="site-section">
        <div className="site-container">
          {notFound ? (
            <article className="site-card" style={{ maxWidth: 680 }}>
              <h1 style={{ margin: '0 0 10px', fontSize: '1.8667em', color: 'var(--heading)' }}>
                Guide not found
              </h1>
              <p style={{ margin: '0 0 18px', fontSize: '1em', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                We could not find a guide matching{' '}
                <code>/guides/{slug ?? ''}</code>. Browse the full list of plain-English guides or
                head straight into the app.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <SiteLink to="/guides" className="site-btn site-btn-primary">
                  <ArrowLeft size={16} aria-hidden="true" /> Browse All Guides
                </SiteLink>
                <SiteLink to="/app" className="site-btn site-btn-outline">
                  Open App — Free
                </SiteLink>
              </div>
            </article>
          ) : activeGuide ? (
            <article className="site-card" style={{ maxWidth: 780 }}>
              <SiteLink to="/guides" className="site-guide-link" style={{ marginBottom: 14 }}>
                <ArrowLeft size={14} aria-hidden="true" /> All Guides
              </SiteLink>
              <div className="site-support-badges">
                <span className="site-guide-meta">{activeGuide.readTime}</span>
                <span className="site-support-cat">Last reviewed {activeGuide.lastReviewed}</span>
              </div>
              <h1 style={{ margin: '8px 0 12px', fontSize: '1.8667em', color: 'var(--heading)' }}>
                {activeGuide.title}
              </h1>
              <p style={{ fontSize: '1.0667em', lineHeight: 1.65, color: 'var(--text)', marginBottom: 22 }}>
                {activeGuide.summary}
              </p>

              {activeGuide.sections.map((section) => (
                <section key={section.heading} style={{ marginTop: 22 }}>
                  <h2 style={{ margin: '0 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((para) => (
                    <p
                      key={para}
                      style={{ margin: '0 0 10px', fontSize: '1em', lineHeight: 1.65, color: 'var(--text)' }}
                    >
                      {para}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="site-proof-list" style={{ marginTop: 10 }}>
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>
                          <CheckCircle2 size={16} aria-hidden="true" className="site-proof-icon" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <p style={{ margin: '22px 0 0', fontSize: '0.8667em', color: 'var(--text-muted)' }}>
                {activeGuide.disclaimer}
              </p>

              <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <SiteLink
                  to={`/app?tab=${activeGuide.targetTab}`}
                  className="site-btn site-btn-primary"
                >
                  {activeGuide.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                </SiteLink>
                <SiteLink to="/app?sample=1" className="site-btn site-btn-outline">
                  Try with Example Bundle
                </SiteLink>
              </div>
            </article>
          ) : (
            <>
              <div className="site-section-head">
                <h1 style={{ margin: '0 0 8px', fontSize: '2em', color: 'var(--heading)' }}>
                  Plain-English Guides
                </h1>
                <p>
                  Practical guides for self-represented litigants preparing Australian family law
                  bundles and ComCourts filings.
                </p>
              </div>

              <div className="site-grid-2">
                {GUIDE_ARTICLES.map((guide) => (
                  <article key={guide.slug} className="site-card site-guide-card">
                    <div>
                      <span className="site-guide-meta">{guide.readTime}</span>
                      <h2 style={{ margin: '6px 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                        {guide.title}
                      </h2>
                      <p>{guide.summary}</p>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
                      <SiteLink to={`/guides/${guide.slug}`} className="site-guide-link">
                        <BookOpen size={14} aria-hidden="true" /> Read guide
                      </SiteLink>
                      <SiteLink to={`/app?tab=${guide.targetTab}`} className="site-guide-link">
                        {guide.ctaLabel} <ArrowRight size={14} aria-hidden="true" />
                      </SiteLink>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="site-disclaimer-box" role="note" style={{ marginTop: 28 }}>
            <div>
              <strong>Document organisation tool only. Not legal advice. Not affiliated with the courts.</strong>{' '}
              Always verify current court rules with the FCFCOA or a qualified lawyer / Legal Aid.
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
