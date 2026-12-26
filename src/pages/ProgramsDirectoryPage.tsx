import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Info, Phone, Search } from 'lucide-react';
import {
  entryMatchesProgram,
  PROGRAM_CATEGORIES,
  PROGRAM_JURISDICTIONS,
  PROGRAMS_DIRECTORY,
  type ProgramEntry,
  type ProgramFilterCategory,
  type ProgramJurisdiction,
} from '../data/programsDirectory';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';

type JurisdictionFilter = 'All' | ProgramJurisdiction;

function ProgramCard({
  entry,
  copiedPhone,
  onCopyPhone,
}: {
  entry: ProgramEntry;
  copiedPhone: string | null;
  onCopyPhone: (phone: string) => void;
}) {
  return (
    <article className="site-card site-guide-card">
      <div>
        <div className="site-support-badges">
          <span className="site-guide-meta">{entry.jurisdiction}</span>
          {entry.programs.map((prog) => (
            <span key={prog} className="site-support-cat">
              {prog}
            </span>
          ))}
        </div>
        <h2 style={{ margin: '8px 0 4px', fontSize: '1.1333em', color: 'var(--heading)' }}>
          {entry.name}
        </h2>
        <p style={{ margin: '0 0 8px', fontSize: '0.8667em', color: 'var(--text-muted)' }}>
          {entry.region}
        </p>

        {entry.phones.length > 0 && (
          <div className="site-support-phones">
            {entry.phones.map((phone) => (
              <span key={phone} className="site-phone-group">
                <a
                  href={`tel:${phone.replace(/\s+/g, '')}`}
                  className="site-phone-link tabular-nums"
                >
                  <Phone size={13} aria-hidden="true" /> {phone}
                </a>
                <button
                  type="button"
                  className="site-copy-btn"
                  onClick={() => onCopyPhone(phone)}
                  aria-label={`Copy ${phone}`}
                  title={`Copy ${phone}`}
                >
                  {copiedPhone === phone ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                </button>
              </span>
            ))}
          </div>
        )}

        {entry.hours && (
          <p style={{ margin: '6px 0 0', fontSize: '0.8667em', color: 'var(--text-muted)' }}>
            Hours: {entry.hours}
          </p>
        )}

        {entry.note && (
          <p style={{ margin: '6px 0 0', fontSize: '0.8667em', color: 'var(--text-muted)' }}>
            {entry.note}
          </p>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginTop: 12,
          flexWrap: 'wrap',
        }}
      >
        <a
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          className="site-guide-link"
        >
          {entry.urlLabel} <ExternalLink size={13} aria-hidden="true" />
        </a>
        <span
          className="tabular-nums"
          style={{ fontSize: '0.78em', color: 'var(--text-muted)' }}
        >
          Verified {entry.lastVerified}
        </span>
      </div>
    </article>
  );
}

export function ProgramsDirectoryPage() {
  const [jurisdiction, setJurisdiction] = useState<JurisdictionFilter>('All');
  const [programType, setProgramType] = useState<ProgramFilterCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const matchesSearch = (entry: ProgramEntry) => {
    if (!q) return true;
    const haystack = [
      entry.name,
      entry.region,
      entry.jurisdiction,
      entry.note ?? '',
      ...entry.programs,
      ...entry.phones,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  };

  const filtered = useMemo(() => {
    return PROGRAMS_DIRECTORY.filter((entry) => {
      if (jurisdiction !== 'All' && entry.jurisdiction !== jurisdiction) return false;
      if (!entryMatchesProgram(entry, programType)) return false;
      return matchesSearch(entry);
    });
  }, [jurisdiction, programType, q]);

  const nationalAlsoAvailable = useMemo(() => {
    if (jurisdiction === 'All' || jurisdiction === 'National') return [];
    return PROGRAMS_DIRECTORY.filter((entry) => {
      if (entry.jurisdiction !== 'National') return false;
      if (!entryMatchesProgram(entry, programType)) return false;
      return matchesSearch(entry);
    });
  }, [jurisdiction, programType, q]);

  function resetFilters() {
    setJurisdiction('All');
    setProgramType('All');
    setQuery('');
  }

  async function handleCopyPhone(phone: string) {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(phone);
      window.setTimeout(() => {
        setCopiedPhone((prev) => (prev === phone ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <div className="site-shell">
      <SiteHeader
        subtitle="Court Programs & Courses"
        activeRoute="programs"
        showQuickExit
      />

      <main id="main-content" tabIndex={-1} className="site-section">
        <div className="site-container">
          <div className="site-section-head">
            <h1 style={{ margin: '0 0 8px', fontSize: '2em', color: 'var(--heading)' }}>
              Australian Family Court Programs &amp; Courses Directory
            </h1>
            <p>
              Separated state/territory providers and national intake lines for parenting courses,
              Children&apos;s Contact Services (CCS), AOD/rehab, behaviour change programs, and
              Family Dispute Resolution (FDR).
            </p>
          </div>

          <div className="site-disclaimer-box" role="note" style={{ marginBottom: 22 }}>
            <Info
              size={18}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent)' }}
            />
            <div>
              <strong>Always check intake and court-order requirements.</strong> Most government-funded
              Children&apos;s Contact Services require both parents to complete separate intakes before
              visits or changeovers begin. For immediate crisis or legal help, see the{' '}
              <SiteLink to="/support">Crisis &amp; Support Directory</SiteLink>.
            </div>
          </div>

          <div className="site-card" style={{ marginBottom: 22 }}>
            <div className="site-filter-group" style={{ marginBottom: 14 }}>
              <label htmlFor="programs-search" className="site-filter-label">
                Search providers, regions, or phone numbers
              </label>
              <div className="site-search-wrap">
                <Search size={16} aria-hidden="true" className="site-search-icon" />
                <input
                  id="programs-search"
                  type="search"
                  className="site-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Centacare, CCS, ADIS, 1300, Brisbane…"
                />
              </div>
            </div>

            <div className="site-filter-group">
              <span className="site-filter-label">State / Territory</span>
              <div className="site-filter-row" role="group" aria-label="Filter by state or territory">
                {(['All', ...PROGRAM_JURISDICTIONS] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={jurisdiction === item}
                    className={`site-chip ${jurisdiction === item ? 'active' : ''}`}
                    onClick={() => setJurisdiction(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="site-filter-group" style={{ marginTop: 14 }}>
              <span className="site-filter-label">Program Type</span>
              <div className="site-filter-row" role="group" aria-label="Filter by program type">
                {PROGRAM_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={programType === item}
                    className={`site-chip ${programType === item ? 'active' : ''}`}
                    onClick={() => setProgramType(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <p
              aria-live="polite"
              style={{ margin: '12px 0 0', fontSize: '0.8667em', color: 'var(--text-muted)' }}
            >
              Showing <strong className="tabular-nums">{filtered.length}</strong>{' '}
              {filtered.length === 1 ? 'program' : 'programs'}
              {jurisdiction !== 'All' ? ` in ${jurisdiction}` : ''}
              {programType !== 'All' ? ` · ${programType}` : ''}
              {q ? ` matching "${query.trim()}"` : ''}.
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="site-card site-empty-state">
              <h2 style={{ margin: '0 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                No programs match those filters
              </h2>
              <p style={{ margin: '0 0 16px' }}>
                Try clearing your search or widening your state/territory or program type filter.
              </p>
              <button
                type="button"
                className="site-btn site-btn-outline"
                onClick={resetFilters}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="site-grid-2">
              {filtered.map((entry) => (
                <ProgramCard
                  key={entry.id}
                  entry={entry}
                  copiedPhone={copiedPhone}
                  onCopyPhone={(phone) => void handleCopyPhone(phone)}
                />
              ))}
            </div>
          )}

          {nationalAlsoAvailable.length > 0 && (
            <section style={{ marginTop: 32 }} aria-labelledby="national-programs-heading">
              <h2
                id="national-programs-heading"
                style={{ margin: '0 0 6px', fontSize: '1.25em', color: 'var(--heading)' }}
              >
                National services also available
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.9em', color: 'var(--text-muted)' }}>
                These Australia-wide lines can help alongside {jurisdiction} providers.
              </p>
              <div className="site-grid-2">
                {nationalAlsoAvailable.map((entry) => (
                  <ProgramCard
                    key={entry.id}
                    entry={entry}
                    copiedPhone={copiedPhone}
                    onCopyPhone={(phone) => void handleCopyPhone(phone)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
