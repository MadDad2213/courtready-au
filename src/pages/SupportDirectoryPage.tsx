import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Phone, Search, ShieldAlert } from 'lucide-react';
import {
  entryMatchesCategory,
  isClosureActive,
  SUPPORT_CATEGORIES,
  SUPPORT_DIRECTORY,
  SUPPORT_JURISDICTIONS,
  type SupportFilterCategory,
  type SupportJurisdiction,
} from '../data/supportDirectory';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';

type JurisdictionFilter = 'All' | SupportJurisdiction;

export function SupportDirectoryPage() {
  const [jurisdiction, setJurisdiction] = useState<JurisdictionFilter>('All');
  const [category, setCategory] = useState<SupportFilterCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUPPORT_DIRECTORY.filter((entry) => {
      if (jurisdiction !== 'All' && entry.jurisdiction !== jurisdiction) return false;
      if (!entryMatchesCategory(entry, category)) return false;
      if (!q) return true;
      const haystack = [
        entry.name,
        entry.roleLabel,
        entry.jurisdiction,
        entry.category,
        entry.note ?? '',
        entry.sms ?? '',
        ...entry.phones,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [jurisdiction, category, query]);

  function resetFilters() {
    setJurisdiction('All');
    setCategory('All');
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
        subtitle="Crisis & Support Directory"
        activeRoute="support"
        showQuickExit
      />

      <main id="main-content" tabIndex={-1} className="site-section">
        <div className="site-container">
          <div className="site-section-head">
            <h1 style={{ margin: '0 0 8px', fontSize: '2em', color: 'var(--heading)' }}>
              Australian Family Law, Crisis &amp; Support Directory
            </h1>
            <p>
              Verified national and state/territory lines checked against official government and
              service websites (December 2026). Physical refuge/shelter street addresses are
              intentionally omitted for resident safety.
            </p>
          </div>

          <div className="site-disclaimer-box" role="note" style={{ marginBottom: 22 }}>
            <ShieldAlert
              size={18}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: 2, color: 'var(--warn)' }}
            />
            <div>
              <strong>In immediate danger, call Triple Zero (000).</strong> Safe accommodation
              referrals are arranged privately through each state&apos;s 24/7 DFV or homelessness
              gateway. <strong>Quick Exit</strong> switches this tab to bom.gov.au immediately,
              but it <em>cannot</em> erase browser history — if someone monitors your device, use a
              private/incognito window or a safe device. Looking for parenting courses, CCS, AOD, or
              behaviour change programs? See the{' '}
              <SiteLink to="/programs">Court Programs Directory</SiteLink>.
            </div>
          </div>

          <div className="site-card" style={{ marginBottom: 22 }}>
            <div className="site-filter-group" style={{ marginBottom: 14 }}>
              <label htmlFor="support-search" className="site-filter-label">
                Search services or phone numbers
              </label>
              <div className="site-search-wrap">
                <Search size={16} aria-hidden="true" className="site-search-icon" />
                <input
                  id="support-search"
                  type="search"
                  className="site-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. 1800, Legal Aid, Lifeline, housing, NSW…"
                />
              </div>
            </div>

            <div className="site-filter-group">
              <span className="site-filter-label">State / Territory</span>
              <div className="site-filter-row" role="group" aria-label="Filter by state or territory">
                {(['All', ...SUPPORT_JURISDICTIONS] as const).map((item) => (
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
              <span className="site-filter-label">Category</span>
              <div className="site-filter-row" role="group" aria-label="Filter by category">
                {SUPPORT_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={category === item}
                    className={`site-chip ${category === item ? 'active' : ''}`}
                    onClick={() => setCategory(item)}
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
              Showing <strong>{filtered.length}</strong>{' '}
              {filtered.length === 1 ? 'service' : 'services'}
              {jurisdiction !== 'All' ? ` in ${jurisdiction}` : ''}
              {category !== 'All' ? ` · ${category}` : ''}
              {query.trim() ? ` matching "${query.trim()}"` : ''}.
            </p>
          </div>

          {filtered.length === 0 ? (
            <div className="site-card site-empty-state">
              <h2 style={{ margin: '0 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                No services match those filters
              </h2>
              <p style={{ margin: '0 0 16px' }}>
                Try clearing your search or widening your state/territory or category filter.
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
              {filtered.map((entry) => {
                const showClosure = isClosureActive(entry);
                return (
                  <article key={entry.id} className="site-card site-guide-card">
                    <div>
                      <div className="site-support-badges">
                        <span className="site-guide-meta">{entry.jurisdiction}</span>
                        <span className="site-support-cat">{entry.roleLabel}</span>
                      </div>
                      <h2 style={{ margin: '6px 0 8px', fontSize: '1.1333em', color: 'var(--heading)' }}>
                        {entry.name}
                      </h2>

                      {entry.phones.length > 0 && (
                        <div className="site-support-phones">
                          {entry.phones.map((phone) => (
                            <span key={phone} className="site-phone-group">
                              <a
                                href={`tel:${phone.replace(/\s+/g, '')}`}
                                className="site-phone-link"
                              >
                                <Phone size={13} aria-hidden="true" /> {phone}
                              </a>
                              <button
                                type="button"
                                className="site-copy-btn"
                                onClick={() => void handleCopyPhone(phone)}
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

                      {entry.sms && (
                        <p style={{ margin: '6px 0 0', fontSize: '0.8667em', color: 'var(--text)' }}>
                          SMS: <strong>{entry.sms}</strong>
                        </p>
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

                      {showClosure && entry.closureNotice && (
                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: '0.8667em',
                            color: 'var(--site-accent-text)',
                            fontWeight: 600,
                          }}
                        >
                          Notice: {entry.closureNotice}
                        </p>
                      )}
                    </div>

                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="site-guide-link"
                    >
                      {entry.urlLabel} <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
