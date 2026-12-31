import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Phone, Printer, RotateCcw } from 'lucide-react';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';
import {
  isPortalClosed,
  parseProgress,
  PORTAL_CLOSED_UNTIL,
  START_PATHWAYS,
  START_PROGRESS_KEY,
  stepKey,
  type StartLink,
  type StartPathway,
  type StartStep,
} from './startData';

interface StartPageProps {
  slug?: string;
  notFound?: boolean;
}

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-AU', { dateStyle: 'long' }).format(
    new Date(`${isoDate}T00:00:00`),
  );
}

function loadProgress(): Set<string> {
  try {
    return parseProgress(localStorage.getItem(START_PROGRESS_KEY));
  } catch {
    return new Set();
  }
}

/** Official sites open in a new tab, so people keep their place in the steps. */
function StepLink({ link }: { link: StartLink }) {
  if (link.href.startsWith('/')) {
    return (
      <SiteLink to={link.href} className="site-start-link">
        {link.label} <ArrowRight size={14} aria-hidden="true" />
      </SiteLink>
    );
  }
  if (link.href.startsWith('tel:')) {
    return (
      <a href={link.href} className="site-start-link tabular-nums">
        {link.label} <Phone size={14} aria-hidden="true" />
      </a>
    );
  }
  return (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className="site-start-link">
      {link.label} <ExternalLink size={14} aria-hidden="true" />
      <span className="site-visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function StepCard({
  step,
  number,
  done,
  onToggle,
}: {
  step: StartStep;
  number: number;
  done: boolean;
  onToggle: () => void;
}) {
  return (
    <li id={step.id} className="site-card site-start-step">
      <h2>
        <span className="site-start-step-label tabular-nums">Step {number}</span>
        {step.title}
      </h2>
      {step.paragraphs.map((para) => (
        <p key={para}>{para}</p>
      ))}
      {step.items && (
        <ul className="site-start-items">
          {step.items.map((item) => (
            <li key={item.text}>
              {item.href ? <StepLink link={{ label: item.text, href: item.href }} /> : item.text}
              {item.note && <span className="site-start-note">{item.note}</span>}
            </li>
          ))}
        </ul>
      )}
      {step.callout && (
        <div className="site-guide-callout" role="note">
          {step.callout}
        </div>
      )}
      {step.links && (
        <div className="site-start-links">
          {step.links.map((link) => (
            <StepLink key={link.href} link={link} />
          ))}
        </div>
      )}
      <label className="site-start-done">
        <input type="checkbox" checked={done} onChange={onToggle} />
        <span>
          {done ? 'Done' : 'Mark as done'}
          <span className="site-visually-hidden">: {step.title}</span>
        </span>
      </label>
    </li>
  );
}

function Notices() {
  const [now, setNow] = useState(() => Date.now());
  const portalClosed = isPortalClosed(now);
  // Updating `now` sets a new timer, so one that fires early is followed by another
  useEffect(() => {
    if (!portalClosed) return;
    const wait = Math.min(PORTAL_CLOSED_UNTIL - now, 2 ** 31 - 1); // the longest delay browsers allow
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [now, portalClosed]);

  return (
    <>
      {portalClosed && (
        <div className="site-guide-callout" role="note">
          <strong>The court’s portal is closed until 9am (AEDT) on Thursday 7 January 2027.</strong>{' '}
          You can still prepare your forms. If something is due or urgent before then, call the court
          on <a href="tel:1300352000">1300 352 000</a>.
        </div>
      )}
      <div className="site-guide-callout" role="note">
        <strong>In Western Australia?</strong> WA has its own family court, with its own forms and
        website. Use the{' '}
        <a href="https://www.familycourt.wa.gov.au/" target="_blank" rel="noopener noreferrer">
          Family Court of Western Australia
          <span className="site-visually-hidden"> (opens in a new tab)</span>
        </a>{' '}
        instead of these steps.
      </div>
    </>
  );
}

function PathwayChooser({ progress }: { progress: Set<string> }) {
  return (
    <>
      <div className="site-section-head">
        <h1 className="site-start-title">Start here</h1>
        <p>
          Never lodged anything with the family court before? Choose what is closest to your
          situation, and we will show you the steps in order.
        </p>
      </div>
      <ul className="site-grid-2 site-start-choices">
        {START_PATHWAYS.map((pathway) => {
          const doneCount = pathway.steps.filter((s) =>
            progress.has(stepKey(pathway.slug, s.id)),
          ).length;
          return (
            <li key={pathway.slug}>
              <SiteLink to={`/start/${pathway.slug}`} className="site-card site-start-choice">
                <span className="site-start-choice-title">
                  {pathway.title} <ArrowRight size={16} aria-hidden="true" />
                </span>
                <span>{pathway.cardText}</span>
                <span className="site-start-count tabular-nums">
                  {doneCount > 0
                    ? `${doneCount} of ${pathway.steps.length} steps done`
                    : `${pathway.steps.length} steps`}
                </span>
              </SiteLink>
            </li>
          );
        })}
      </ul>
      <Notices />
      <p className="site-start-disclaimer">
        Not sure which one fits? Call the Family Relationship Advice Line on{' '}
        <a href="tel:1800050321" className="tabular-nums">
          1800 050 321
        </a>
        . This is general information, not legal advice. CourtReady AU is not affiliated with any
        court.
      </p>
    </>
  );
}

function PathwaySteps({
  pathway,
  progress,
  onToggle,
  onClear,
}: {
  pathway: StartPathway;
  progress: Set<string>;
  onToggle: (key: string) => void;
  onClear: () => void;
}) {
  const doneCount = pathway.steps.filter((s) => progress.has(stepKey(pathway.slug, s.id))).length;
  return (
    <>
      <div className="site-guide-topbar site-no-print">
        <SiteLink to="/start" className="site-start-link">
          <ArrowLeft size={14} aria-hidden="true" /> Choose something else
        </SiteLink>
        <button
          type="button"
          className="site-btn site-btn-outline site-btn-compact"
          onClick={() => window.print()}
        >
          <Printer size={14} aria-hidden="true" /> Print steps
        </button>
      </div>

      <div className="site-section-head site-start-head">
        <h1 className="site-start-title">{pathway.title}</h1>
        <p>{pathway.intro}</p>
      </div>
      <Notices />

      <div className="site-start-progress">
        <span role="status" className="tabular-nums">
          {doneCount} of {pathway.steps.length} steps done
        </span>
        {doneCount > 0 && (
          <button
            type="button"
            className="site-btn site-btn-outline site-btn-compact site-no-print"
            onClick={onClear}
          >
            <RotateCcw size={14} aria-hidden="true" /> Clear ticks
          </button>
        )}
      </div>

      <ol className="site-start-steps">
        {pathway.steps.map((step, idx) => {
          const key = stepKey(pathway.slug, step.id);
          return (
            <StepCard
              key={step.id}
              step={step}
              number={idx + 1}
              done={progress.has(key)}
              onToggle={() => onToggle(key)}
            />
          );
        })}
      </ol>

      <section className="site-start-sources" aria-labelledby="start-sources">
        <h2 id="start-sources">Where this comes from</h2>
        <p>
          We checked these steps against the court’s website on{' '}
          <time dateTime={pathway.lastReviewed} className="tabular-nums">
            {formatDate(pathway.lastReviewed)}
          </time>
          . Rules and forms change, so follow the court’s page if it says something different.
        </p>
        <div className="site-start-links">
          {pathway.sources.map((link) => (
            <StepLink key={link.href} link={link} />
          ))}
        </div>
        <p className="site-start-disclaimer">
          This is general information, not legal advice. CourtReady AU is not affiliated with any
          court. Your ticks are saved only in this browser, so anyone who can use it may see them.
        </p>
      </section>
    </>
  );
}

export function StartPage({ slug, notFound = false }: StartPageProps) {
  const [progress, setProgress] = useState<Set<string>>(loadProgress);
  // Pick up ticks made in another tab, so saving here does not wipe them (key is null after a full clear)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === START_PROGRESS_KEY || e.key === null) setProgress(loadProgress());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const pathway = notFound ? undefined : START_PATHWAYS.find((p) => p.slug === slug);

  const saveProgress = (next: Set<string>) => {
    setProgress(next);
    try {
      if (next.size > 0) localStorage.setItem(START_PROGRESS_KEY, JSON.stringify([...next]));
      else localStorage.removeItem(START_PROGRESS_KEY);
    } catch {
      // Ticks still work for this visit when storage is unavailable
    }
  };

  const toggleStep = (key: string) => {
    const next = new Set(progress);
    if (!next.delete(key)) next.add(key);
    saveProgress(next);
  };

  return (
    <div className="site-shell">
      <SiteHeader subtitle="Start Here" activeRoute="start" />
      <main id="main-content" tabIndex={-1} className="site-section">
        <div className="site-container site-start">
          {notFound && (
            <div className="site-guide-callout" role="note">
              We could not find that page. Choose from the options below.
            </div>
          )}
          {pathway ? (
            <PathwaySteps
              pathway={pathway}
              progress={progress}
              onToggle={toggleStep}
              onClear={() =>
                saveProgress(
                  new Set([...progress].filter((key) => !key.startsWith(`${pathway.slug}/`))),
                )
              }
            />
          ) : (
            <PathwayChooser progress={progress} />
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
