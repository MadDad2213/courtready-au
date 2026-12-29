import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Link2,
  Printer,
  Search,
} from 'lucide-react';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';
import {
  filterGuides,
  GUIDE_ARTICLES,
  GUIDE_STAGES,
  getGuideNeighbors,
  getGuidesInOrder,
  type GuideStageId,
} from './guidesData';

interface GuidesPageProps {
  slug?: string;
  notFound?: boolean;
}

export function GuidesPage({ slug, notFound = false }: GuidesPageProps) {
  const [stageFilter, setStageFilter] = useState<GuideStageId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const orderedGuides = useMemo(() => getGuidesInOrder(), []);
  const filteredGuides = useMemo(() => filterGuides(stageFilter, query), [stageFilter, query]);
  const activeGuide = slug && !notFound ? GUIDE_ARTICLES.find((g) => g.slug === slug) : undefined;
  const activeStage = activeGuide
    ? GUIDE_STAGES.find((s) => s.id === activeGuide.stage)
    : undefined;
  const neighbors = activeGuide ? getGuideNeighbors(activeGuide.slug) : {};
  const relatedGuides = activeGuide
    ? activeGuide.relatedSlugs
        .map((relSlug) => orderedGuides.find((g) => g.slug === relSlug))
        .filter((g): g is (typeof orderedGuides)[number] => Boolean(g))
    : [];

  const handleCopyLink = async (guideSlug: string) => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    const url = `${window.location.origin}/guides/${guideSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(guideSlug);
      window.setTimeout(() => {
        setCopiedSlug((prev) => (prev === guideSlug ? null : prev));
      }, 2000);
    } catch {
      // Clipboard may be blocked in restricted browser contexts; ignore silently.
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const groupedStages = useMemo(() => {
    return GUIDE_STAGES.map((stage) => ({
      stage,
      guides: filteredGuides.filter((g) => g.stage === stage.id),
    })).filter((group) => group.guides.length > 0);
  }, [filteredGuides]);

  const hasFilters = stageFilter !== 'all' || query.trim().length > 0;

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
              <p
                style={{
                  margin: '0 0 18px',
                  fontSize: '1em',
                  color: 'var(--text-muted)',
                  lineHeight: 1.6,
                }}
              >
                We could not find a guide matching <code>/guides/{slug ?? ''}</code>. Browse the
                full chronological list of plain-English guides or head straight into the app.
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
            <article className="site-card site-guide-article">
              <div className="site-guide-topbar site-no-print">
                <SiteLink to="/guides" className="site-guide-link">
                  <ArrowLeft size={14} aria-hidden="true" /> All Guides
                </SiteLink>
                <div className="site-guide-actions">
                  <button
                    type="button"
                    className="site-btn site-btn-outline site-btn-compact"
                    onClick={() => handleCopyLink(activeGuide.slug)}
                  >
                    {copiedSlug === activeGuide.slug ? (
                      <>
                        <Check size={14} aria-hidden="true" /> Link copied
                      </>
                    ) : (
                      <>
                        <Link2 size={14} aria-hidden="true" /> Copy link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="site-btn site-btn-outline site-btn-compact"
                    onClick={handlePrint}
                  >
                    <Printer size={14} aria-hidden="true" /> Print guide
                  </button>
                </div>
              </div>

              <div className="site-support-badges" style={{ marginTop: 14 }}>
                <span className="site-step-badge tabular-nums">
                  Step {activeGuide.order} of {orderedGuides.length}
                </span>
                {activeStage && <span className="site-support-cat">{activeStage.shortLabel}</span>}
                <span className="site-guide-meta">{activeGuide.readTime}</span>
                <span className="site-support-cat tabular-nums">
                  Last reviewed {activeGuide.lastReviewed}
                </span>
              </div>

              <h1 style={{ margin: '10px 0 12px', fontSize: '1.8667em', color: 'var(--heading)' }}>
                {activeGuide.title}
              </h1>
              <p
                style={{
                  fontSize: '1.0667em',
                  lineHeight: 1.65,
                  color: 'var(--text)',
                  marginBottom: 18,
                }}
              >
                {activeGuide.summary}
              </p>

              {activeGuide.sections.length > 1 && (
                <nav
                  aria-label="On this page"
                  className="site-guide-toc site-no-print"
                >
                  <div className="site-filter-label">On this page</div>
                  <ul>
                    {activeGuide.sections.map((section) => (
                      <li key={section.id}>
                        <a href={`#${section.id}`}>{section.heading}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              {activeGuide.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="site-guide-section"
                >
                  <h2 style={{ margin: '0 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((para) => (
                    <p
                      key={para}
                      style={{
                        margin: '0 0 10px',
                        fontSize: '1em',
                        lineHeight: 1.65,
                        color: 'var(--text)',
                      }}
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
                  {section.callout && (
                    <div className="site-guide-callout" role="note">
                      {section.callout}
                    </div>
                  )}
                </section>
              ))}

              <p style={{ margin: '24px 0 0', fontSize: '0.8667em', color: 'var(--text-muted)' }}>
                {activeGuide.disclaimer}
              </p>

              <div
                className="site-no-print"
                style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 12 }}
              >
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

              {(neighbors.prev || neighbors.next) && (
                <nav
                  aria-label="Chronological guide navigation"
                  className="site-guide-neighbors site-no-print"
                >
                  {neighbors.prev ? (
                    <SiteLink
                      to={`/guides/${neighbors.prev.slug}`}
                      className="site-neighbor-card"
                    >
                      <span className="site-neighbor-label tabular-nums">
                        <ArrowLeft size={14} aria-hidden="true" /> Previous · Step{' '}
                        {neighbors.prev.order}
                      </span>
                      <span className="site-neighbor-title">{neighbors.prev.title}</span>
                    </SiteLink>
                  ) : (
                    <div />
                  )}
                  {neighbors.next ? (
                    <SiteLink
                      to={`/guides/${neighbors.next.slug}`}
                      className="site-neighbor-card site-neighbor-next"
                    >
                      <span className="site-neighbor-label tabular-nums">
                        Next · Step {neighbors.next.order}{' '}
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                      <span className="site-neighbor-title">{neighbors.next.title}</span>
                    </SiteLink>
                  ) : (
                    <div />
                  )}
                </nav>
              )}

              {relatedGuides.length > 0 && (
                <section className="site-guide-related site-no-print">
                  <div className="site-filter-label" style={{ marginBottom: 10 }}>
                    Related guides
                  </div>
                  <div className="site-guide-related-list">
                    {relatedGuides.map((rel) => (
                      <SiteLink
                        key={rel.slug}
                        to={`/guides/${rel.slug}`}
                        className="site-guide-link"
                      >
                        <BookOpen size={14} aria-hidden="true" /> Step {rel.order}: {rel.title}
                      </SiteLink>
                    ))}
                  </div>
                </section>
              )}
            </article>
          ) : (
            <>
              <div className="site-section-head">
                <h1 style={{ margin: '0 0 8px', fontSize: '2em', color: 'var(--heading)' }}>
                  Plain-English Guides
                </h1>
                <p>
                  A chronological, step-by-step path for self-represented litigants — from checking
                  legal support and organising evidence to splitting under 30 MB for ComCourts and
                  keeping offline backups.
                </p>
              </div>

              <div className="site-card site-guide-controls site-no-print">
                <div className="site-filter-group">
                  <label htmlFor="guides-search" className="site-filter-label">
                    Search guides
                  </label>
                  <div className="site-search-wrap">
                    <Search size={16} aria-hidden="true" className="site-search-icon" />
                    <input
                      id="guides-search"
                      type="search"
                      className="site-search-input"
                      placeholder={'Search Rule 5.08, 30\u00A0MB, Harman, redaction, chronology…'}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="site-filter-group">
                  <span className="site-filter-label">Filter by stage</span>
                  <div className="site-filter-row" role="group" aria-label="Filter guides by stage">
                    <button
                      type="button"
                      className={`site-chip${stageFilter === 'all' ? ' active' : ''}`}
                      onClick={() => setStageFilter('all')}
                    >
                      All stages ({orderedGuides.length})
                    </button>
                    {GUIDE_STAGES.map((stage) => {
                      const count = orderedGuides.filter((g) => g.stage === stage.id).length;
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          className={`site-chip${stageFilter === stage.id ? ' active' : ''}`}
                          onClick={() => setStageFilter(stage.id)}
                        >
                          {stage.shortLabel} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {groupedStages.length === 0 ? (
                <div className="site-card site-empty-state">
                  <p style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>
                    No guides matched your search. Try a different keyword or view all stages.
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      className="site-btn site-btn-outline"
                      onClick={() => {
                        setStageFilter('all');
                        setQuery('');
                      }}
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="site-guide-stages">
                  {groupedStages.map(({ stage, guides }) => (
                    <section key={stage.id} className="site-guide-stage">
                      <div className="site-guide-stage-head">
                        <h2>{stage.label}</h2>
                        <p>{stage.description}</p>
                      </div>
                      <div className="site-grid-2">
                        {guides.map((guide) => (
                          <article key={guide.slug} className="site-card site-guide-card">
                            <div>
                              <div className="site-support-badges">
                                <span className="site-step-badge tabular-nums">
                                  Step {guide.order}
                                </span>
                                <span className="site-guide-meta">{guide.readTime}</span>
                              </div>
                              <h3
                                style={{
                                  margin: '8px 0 8px',
                                  fontSize: '1.15em',
                                  color: 'var(--heading)',
                                }}
                              >
                                {guide.title}
                              </h3>
                              <p>{guide.summary}</p>
                            </div>
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 14,
                                alignItems: 'center',
                              }}
                            >
                              <SiteLink to={`/guides/${guide.slug}`} className="site-guide-link">
                                <BookOpen size={14} aria-hidden="true" /> Read guide
                              </SiteLink>
                              <SiteLink
                                to={`/app?tab=${guide.targetTab}`}
                                className="site-guide-link"
                              >
                                {guide.ctaLabel} <ArrowRight size={14} aria-hidden="true" />
                              </SiteLink>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="site-disclaimer-box" role="note" style={{ marginTop: 28 }}>
            <div>
              <strong>
                Document organisation tool only. Not legal advice. Not affiliated with the courts.
              </strong>{' '}
              Always verify current court rules with the FCFCOA or a qualified lawyer / Legal Aid.
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
