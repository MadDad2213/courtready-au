import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Info,
  Phone,
  Search,
} from 'lucide-react';
import {
  JURISDICTIONS,
  LAW_REFERENCE_ENTRIES,
  type JurisdictionCode,
  type LawCategory,
} from './lawReference';

const PINNED_STORAGE_KEY = 'courtready-law-pins';

function loadPinnedIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function LawLibraryTab() {
  const [jurisdiction, setJurisdiction] = useState<JurisdictionCode>('Cth');
  const [category, setCategory] = useState<'all' | LawCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>(loadPinnedIds);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const activeJurisdiction = useMemo(
    () => JURISDICTIONS.find((j) => j.code === jurisdiction) ?? JURISDICTIONS[0],
    [jurisdiction],
  );

  const availableCategories = useMemo(() => {
    const cats = new Set<LawCategory>();
    for (const entry of LAW_REFERENCE_ENTRIES) {
      if (entry.jurisdiction === jurisdiction) cats.add(entry.category);
    }
    return Array.from(cats);
  }, [jurisdiction]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LAW_REFERENCE_ENTRIES.filter((entry) => {
      if (entry.jurisdiction !== jurisdiction) return false;
      if (category !== 'all' && entry.category !== category) return false;
      if (pinnedOnly && !pinnedIds.includes(entry.id)) return false;
      if (!q) return true;
      return (
        entry.citation.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.checklist.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [jurisdiction, category, searchQuery, pinnedOnly, pinnedIds]);

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleCopyCitation = async (id: string, citation: string) => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="page-stack">
      <div className="banner banner-warn" role="note">
        <span>
          <AlertTriangle size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
          <strong>Reference summary only — not legal advice.</strong> Always verify current
          wording on official legislation sites or with your lawyer.
        </span>
      </div>

      <section className="panel selfrep-guide-card" aria-labelledby="selfrep-guide-heading">
        <header
          className="panel-header"
          style={{ marginBottom: guideOpen ? 12 : 0, cursor: 'pointer' }}
          onClick={() => setGuideOpen((o) => !o)}
        >
          <div>
            <h2
              id="selfrep-guide-heading"
              className="panel-title"
              style={{
                fontSize: '0.9375rem',
                textTransform: 'none',
                letterSpacing: '-0.01em',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Compass size={16} style={{ color: 'var(--accent)' }} />
              First time representing yourself?
            </h2>
            <p className="panel-subtitle">
              Plain-English overview: 5-step order, common traps, free support &amp; Legal Aid guide.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            aria-expanded={guideOpen}
            onClick={(e) => { e.stopPropagation(); setGuideOpen((o) => !o); }}
          >
            {guideOpen ? 'Collapse' : 'Show Guide'}
          </button>
        </header>

        {guideOpen && (
          <div>
          <div className="selfrep-guide-grid">
          <div className="selfrep-guide-box">
            <h3>1. Simple 5-Step Order</h3>
            <ol>
              <li>Gather your supporting files (PDFs, screenshots, letters, receipts).</li>
              <li>Put them in order and label annexures to match your affidavit.</li>
              <li>Check Rule 5.08 page and annexure limits for your division.</li>
              <li>Export your stamped, bookmarked PDF (auto-split under 30 MB if needed).</li>
              <li>
                Upload to the Commonwealth Courts Portal, then wait for the sealed copy before
                serving the other party and ICL (and filing an Affidavit of Service).
              </li>
            </ol>
          </div>

          <div className="selfrep-guide-box">
            <h3>2. Three Common Traps</h3>
            <ul>
              <li>
                <strong>Uploading is NOT serving:</strong> You still need to serve the sealed
                copies on the other party.
              </li>
              <li>
                <strong>Privacy &amp; s 114Q:</strong> Never post court documents, screenshots, or
                case details publicly online.
              </li>
              <li>
                <strong>Harman undertaking:</strong> Documents received through court disclosure
                can generally only be used for the court case itself, not shared outside it.
              </li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>3. Free Australian Support</h3>
            <ul>
              <li>
                <Phone size={12} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                <strong>Family Relationships Advice Line:</strong> 1800 050 321
              </li>
              <li>
                <Phone size={12} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                <strong>1800RESPECT (24/7):</strong> 1800 737 732
              </li>
              <li>
                <Phone size={12} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
                <strong>Lifeline (24/7):</strong> 13 11 14
              </li>
              <li>
                <strong>Legal Aid:</strong> Contact Legal Aid in your state or territory for free
                legal information or duty lawyer help.
              </li>
            </ul>
          </div>
          </div>
        <div className="selfrep-funding-section">
          <div className="selfrep-funding-header">
            <h3 className="selfrep-funding-title">
              Funding Options: Legal Aid vs Self-Funding
            </h3>
            <p className="selfrep-funding-sub">
              Eligibility rules, financial thresholds, and client contributions vary by state and
              territory. General information only — not legal advice.
            </p>
          </div>

          <div className="selfrep-funding-grid">
            <div className="selfrep-guide-box">
              <h3>Official Legal Aid Eligibility Criteria</h3>
              <ul>
                <li>
                  <strong>Means Test:</strong> Looks at your weekly disposable income (after tax,
                  housing, childcare, and child support/maintenance paid) and assets (household
                  goods, tools of trade, and usually an average car/home equity have separate
                  exclusions). Receiving full Centrelink benefits generally helps satisfy the income
                  part. Grants often still carry an upfront contribution and can place a charge over
                  real estate if costs exceed a state threshold.
                </li>
                <li>
                  <strong>Merit Test (3 checks):</strong> Reasonable prospect of success (generally
                  stronger than 50/50), the &ldquo;prudent self-funding litigant&rdquo; test (would
                  a sensible person spend their own money on this outcome?), and whether it is an
                  appropriate use of limited public funds. Merit is reviewed continuously throughout a
                  grant.
                </li>
                <li>
                  <strong>Forum &amp; Guidelines Tests:</strong> Must be heard in the right
                  court/jurisdiction and fit within funding guidelines (e.g., parenting disputes
                  usually qualify ahead of standalone divorce or property settlements where private
                  lawyers can be paid from settlement funds).
                </li>
                <li>
                  <strong>Family Violence Cross-Examination Scheme (s 102NA):</strong> If a judge
                  bans direct personal cross-examination in a family law matter, parties may be
                  eligible for representation through their state Legal Aid commission under the
                  Commonwealth scheme even if they normally wouldn&rsquo;t qualify for a general
                  grant.
                </li>
              </ul>
            </div>

            <div className="selfrep-guide-box">
              <h3>Practical Do&rsquo;s &amp; Don&rsquo;ts When Applying</h3>
              <p style={{ margin: '0 0 4px', fontSize: '0.78125rem', fontWeight: 700, color: 'var(--ok)' }}>
                Do&rsquo;s
              </p>
              <ul style={{ marginBottom: 10 }}>
                <li>
                  Apply early (grants generally don&rsquo;t backdate work done before approval).
                </li>
                <li>
                  Gather income/asset proof upfront (Centrelink statement, payslips, tax return,
                  bank statements, mortgage/rent details).
                </li>
                <li>
                  Keep your matter focused on genuine issues in dispute and update Legal Aid if
                  major documents, reports, or orders change merit.
                </li>
                <li>
                  Also check Community Legal Centres and court fee exemption forms if you hold a
                  concession card or face financial hardship.
                </li>
              </ul>
              <p
                style={{
                  margin: '0 0 4px',
                  fontSize: '0.78125rem',
                  fontWeight: 700,
                  color: 'var(--danger)',
                }}
              >
                Don&rsquo;ts
              </p>
              <ul>
                <li>
                  Don&rsquo;t assume a &ldquo;no&rdquo; on full representation means zero help — ask
                  about free phone advice, duty lawyers, or Family Dispute Resolution conferences.
                </li>
                <li>
                  Don&rsquo;t leave out relevant financial details or bank accounts when completing
                  the means test.
                </li>
                <li>
                  Don&rsquo;t assume property settlement or simple divorce applications will be
                  funded (most commissions exclude them unless special circumstances apply).
                </li>
                <li>
                  Don&rsquo;t assume Legal Aid pays 100% with zero strings — check any contribution
                  amount, funding cap, or property charge before signing.
                </li>
              </ul>
            </div>
          </div>

          <div className="selfrep-guide-box" style={{ marginTop: 12 }}>
            <h3>Official Websites &amp; Phone Numbers</h3>
            <div className="selfrep-links-grid">
              {[
                {
                  name: 'National Legal Aid',
                  url: 'https://nationallegalaid.org.au/find-legal-help',
                  phone: 'Find Legal Help',
                },
                {
                  name: "Attorney-General's Legal Assistance",
                  url: 'https://www.ag.gov.au/legal-system/legal-assistance-services',
                  phone: 'Gov Directory',
                },
                {
                  name: 'FCFCOA Fee Exemption (Hardship)',
                  url: 'https://www.fcfcoa.gov.au/fl/forms/app-fee-exemption-fin',
                  phone: 'Court Form',
                },
                {
                  name: 'Legal Aid ACT',
                  url: 'https://www.legalaidact.org.au/',
                  phone: '1300 654 314',
                },
                {
                  name: 'Legal Aid NSW',
                  url: 'https://www.legalaid.nsw.gov.au/',
                  phone: '1300 888 529',
                },
                {
                  name: 'Legal Aid NT',
                  url: 'https://www.legalaid.nt.gov.au/',
                  phone: '1800 019 343',
                },
                {
                  name: 'Legal Aid Queensland',
                  url: 'https://www.legalaid.qld.gov.au/',
                  phone: '1300 651 188',
                },
                {
                  name: 'Legal Services Commission of SA',
                  url: 'https://www.lsc.sa.gov.au/',
                  phone: '1300 366 424',
                },
                {
                  name: 'Tasmania Legal Aid',
                  url: 'https://www.legalaid.tas.gov.au/',
                  phone: '1300 366 611',
                },
                {
                  name: 'Victoria Legal Aid',
                  url: 'https://www.legalaid.vic.gov.au/',
                  phone: '1300 792 387',
                },
                {
                  name: 'Legal Aid WA',
                  url: 'https://www.legalaid.wa.gov.au/',
                  phone: '1300 650 579',
                },
              ].map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="selfrep-ext-link"
                >
                  <span className="selfrep-ext-link-name">{link.name}</span>
                  <span className="selfrep-ext-link-phone">
                    {link.phone}{' '}
                    <ExternalLink size={11} style={{ verticalAlign: 'middle', marginLeft: 2 }} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
          </div>
        )}
      </section>

      {/* Court-Ordered Programs */}
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Court-Ordered Programs &amp; Courses</h2>
            <p className="panel-subtitle">
              Programs the court commonly orders parties to complete. General information only — always check the specific order wording and confirm with the program provider.
            </p>
          </div>
        </header>

        <div className="selfrep-guide-grid">

          <div className="selfrep-guide-box">
            <h3>Circle of Security (CoS)</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Attachment-based parenting program. Typically 8–10 weeks, group format.
            </p>
            <ul>
              <li><strong>What it is:</strong> Helps parents understand child attachment needs and respond more sensitively. Not about parenting failure — framed as skill-building.</li>
              <li><strong>Who orders it:</strong> FCFCOA, sometimes recommended in Family Reports or ICL submissions.</li>
              <li><strong>Proof of completion:</strong> Ask the provider for a signed certificate or letter on letterhead. Annex it to your affidavit with the date, provider name, and location.</li>
              <li><strong>Find a provider:</strong> <a href="https://circleofsecurity.net/find-a-facilitator/" target="_blank" rel="noopener noreferrer">circleofsecurity.net</a> or through your local Family Relationships Centre.</li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>Kids First (Relationships Australia)</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Parenting program focused on children's needs during separation. Typically 2 sessions.
            </p>
            <ul>
              <li><strong>What it is:</strong> Helps separated parents understand the impact of conflict on children and develop child-focused parenting.</li>
              <li><strong>Who orders it:</strong> Often ordered or strongly encouraged at first court date or in consent orders.</li>
              <li><strong>Proof of completion:</strong> Relationships Australia issues a certificate. Keep the original and make a clear scan to annex.</li>
              <li><strong>Find a provider:</strong> <a href="https://www.relationships.org.au/" target="_blank" rel="noopener noreferrer">relationships.org.au</a> — search by state.</li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>New Roads (Alcohol &amp; Other Drugs)</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Court-ordered drug and alcohol assessment and counselling program.
            </p>
            <ul>
              <li><strong>What it is:</strong> Assessment followed by counselling sessions. Can be individual or group. Sometimes paired with random drug testing orders.</li>
              <li><strong>Who orders it:</strong> FCFCOA where substance use is raised in proceedings (affidavit allegations, Family Report recommendations, ICL concerns).</li>
              <li><strong>Proof of completion:</strong> Request a letter from your New Roads counsellor confirming attendance, dates, and program completion. This is separate from any drug test results.</li>
              <li><strong>Note:</strong> If you are also subject to a drug testing order, keep test results and the program certificate as separate annexures — they prove different things.</li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>Men's Behaviour Change Program (MBCP)</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Group program for men who have used family violence. Typically 20–24 weeks.
            </p>
            <ul>
              <li><strong>What it is:</strong> Structured group work addressing patterns of controlling or violent behaviour. Run by accredited providers under state/territory frameworks.</li>
              <li><strong>Who orders it:</strong> FCFCOA or state Magistrates Court where family violence findings or allegations are live.</li>
              <li><strong>Proof of completion:</strong> Provider issues a completion letter. Interim completion reports (e.g. at 12 weeks) can also be provided if ordered by the court mid-proceedings.</li>
              <li><strong>SA providers:</strong> Relationships Australia SA, Centacare, Uniting Communities. Check your order for the named provider.</li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>Parenting Orders Program (POP)</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Post-order program to help parents implement parenting orders. Up to 8 sessions.
            </p>
            <ul>
              <li><strong>What it is:</strong> Practical support for parents after final or interim orders are made — communication, handover, managing conflict.</li>
              <li><strong>Who orders it:</strong> Often ordered at the same time as parenting orders, or recommended by the court where compliance is a concern.</li>
              <li><strong>Proof of completion:</strong> Family Relationships Centre issues a letter. Keep this with your orders documents.</li>
              <li><strong>Find a provider:</strong> <a href="https://www.familyrelationships.gov.au/" target="_blank" rel="noopener noreferrer">familyrelationships.gov.au</a></li>
            </ul>
          </div>

          <div className="selfrep-guide-box">
            <h3>Family Dispute Resolution (FDR) / Mediation</h3>
            <p style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Mandatory pre-filing requirement for most parenting applications (s 60I FLA).
            </p>
            <ul>
              <li><strong>What it is:</strong> Mediation with an accredited FDR practitioner before you can file a parenting application. The practitioner issues a s 60I certificate.</li>
              <li><strong>The certificate:</strong> There are different certificate types — including where the other party refused to attend or where FDR was not appropriate (e.g. family violence). The type matters.</li>
              <li><strong>Proof:</strong> The s 60I certificate itself. File it with your initiating application. Keep the original.</li>
              <li><strong>Exemptions:</strong> Family violence, child abuse, urgency, consent orders — you may not need to attend. Get legal advice if unsure.</li>
            </ul>
          </div>

        </div>

        <div className="banner banner-warn" role="note" style={{ marginTop: 14 }}>
          Always read your specific court order carefully — the order will name the program, provider (sometimes), and timeframe. If a provider is not named, contact the court registry or your lawyer before enrolling somewhere that may not be accepted.
        </div>
      </section>

      <section className="panel">
        <header className="panel-header">
          <div>
            <h2 className="panel-title">Australian Family Law &amp; Intersecting Legislation</h2>
            <p className="panel-subtitle">
              Structured offline-searchable library. Browsers cannot live-scrape government
              legislation portals due to CORS, so official links open directly in a new tab.
            </p>
          </div>
          <div className="actions">
            <a
              href={activeJurisdiction.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              <ExternalLink size={14} /> Open {activeJurisdiction.officialLabel}
            </a>
            <a
              href={activeJurisdiction.austliiUrl}
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              <ExternalLink size={14} /> AustLII ({activeJurisdiction.code})
            </a>
          </div>
        </header>

        <div className="jurisdiction-pills" role="tablist" aria-label="Jurisdiction switcher">
          {JURISDICTIONS.map((j) => (
            <button
              key={j.code}
              type="button"
              role="tab"
              aria-selected={jurisdiction === j.code}
              className={`jurisdiction-pill ${jurisdiction === j.code ? 'active' : ''}`}
              onClick={() => {
                setJurisdiction(j.code);
                setCategory('all');
              }}
            >
              {j.label}
            </button>
          ))}
        </div>

        <div className="info-note" style={{ marginTop: 10 }}>
          <Info size={14} />
          <span>
            Viewing <strong>{activeJurisdiction.fullName}</strong>.{' '}
            {jurisdiction === 'Cth'
              ? 'Includes Family Law Act 1975, FCFCOA Rules 2021, Evidence Act 1995, and ComCourts eFiling Rules.'
              : 'Includes intersecting state/territory Family Violence, Surveillance/Recording, Child Protection, and Legal Profession legislation.'}
          </span>
        </div>

        <div className="filter-toolbar" style={{ marginTop: 12, marginBottom: 0, paddingBottom: 0, borderBottom: 0 }}>
          <div className="search-box">
            <Search size={14} />
            <input
              className="input search-input"
              placeholder={`Search ${activeJurisdiction.code} sections, rules, or keywords…`}
              aria-label="Search law library"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="chip-group">
            <button
              type="button"
              className={`chip ${category === 'all' ? 'active' : ''}`}
              onClick={() => setCategory('all')}
            >
              All Categories
            </button>
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              className={`chip ${pinnedOnly ? 'active' : ''}`}
              onClick={() => setPinnedOnly((p) => !p)}
            >
              <Bookmark size={12} style={{ verticalAlign: '-1px', marginRight: 3 }} />
              Pinned ({pinnedIds.length})
            </button>
          </div>
        </div>
      </section>

      <div className="law-grid">
        {filteredEntries.map((entry) => {
          const isPinned = pinnedIds.includes(entry.id);
          return (
            <article key={entry.id} className="panel law-card">
              <div className="law-card-header">
                <div>
                  <div className="law-card-badges">
                    <span className="badge badge-accent">{entry.citation}</span>
                    <span className="badge badge-neutral">{entry.category}</span>
                  </div>
                  <h3 className="law-card-title">{entry.title}</h3>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className={`btn btn-icon ${isPinned ? 'btn-pinned' : ''}`}
                    aria-label={isPinned ? `Unpin ${entry.citation}` : `Pin ${entry.citation}`}
                    title={isPinned ? 'Unpin section' : 'Pin favourite section'}
                    onClick={() => togglePin(entry.id)}
                  >
                    <Bookmark size={14} aria-hidden="true" fill={isPinned ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => void handleCopyCitation(entry.id, entry.citation)}
                  >
                    {copiedId === entry.id ? <Check size={13} /> : <Copy size={13} />}
                    {copiedId === entry.id ? 'Copied' : 'Copy citation'}
                  </button>
                </div>
              </div>

              <p className="law-card-summary">{entry.summary}</p>

              <ul className="law-checklist">
                {entry.checklist.map((point, idx) => (
                  <li key={`${entry.id}-pt-${idx}`}>{point}</li>
                ))}
              </ul>

              {entry.officialUrl && (
                <div className="law-card-footer">
                  <a
                    href={entry.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="law-external-link"
                  >
                    {entry.officialLabel || 'Open Official Legislation'}
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </article>
          );
        })}

        {filteredEntries.length === 0 && (
          <section className="panel">
            <div className="empty-state">
              No legislation entries match the current jurisdiction, category, or search filter.
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
