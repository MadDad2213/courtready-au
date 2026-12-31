import { useEffect, useState } from 'react';
import { HelpCircle, Sparkles, X } from 'lucide-react';
import type { ActiveNudge } from './useConfusionTriggers';

interface SpotlightSpec {
  selector: string;
  label: string;
}

interface SmartHelperProps {
  nudge: ActiveNudge | null;
  spotlight: SpotlightSpec | null;
  onSetSpotlight: (spec: SpotlightSpec | null) => void;
  onDismiss: () => void;
  onTurnOffHints: () => void;
  onOpenLawLibrary: () => void;
}

const GUIDE_CONTENT: Record<
  string,
  {
    message: string;
    steps: string[];
    spotlight: SpotlightSpec;
  }
> = {
  bundle: {
    message: 'Stuck? Need a hand setting up your bundle or Division?',
    steps: [
      'Choose Div 1 (25 pp / 10 annexures), Div 2 (10 pp / 5 annexures), or Final Hearing.',
      'Drop PDF, image, text, or .eml files into the dropzone — duplicates and restricted names are flagged automatically.',
      'Click Export PDF when ready, or open Portal & Export to check ComCourts rules.',
    ],
    spotlight: { selector: '[data-spotlight="division"]', label: 'Choose Div 1 or Div 2 here' },
  },
  portal: {
    message: 'Getting ready for the Commonwealth Courts Portal?',
    steps: [
      'On Bundle & Exhibits, open More Options and set Split Limit to 30 MB (or 20–25 MB) so no single PDF exceeds the Portal cap.',
      'Click "Fix & / \'" if any filename has ampersands or apostrophes.',
      'Upload 00_Index.pdf first, then Part_1, Part_2 in sequence.',
    ],
    spotlight: { selector: '[data-spotlight="export"]', label: 'Click Export PDF when ready' },
  },
  troubleshoot: {
    message: 'Need a quick fix for a warning?',
    steps: [
      'Use the 1-click fix buttons next to any yellow or red check.',
      'Exclude restricted files (like 16520048) unless you have Court leave.',
      'Check the Law Library tab for Rule 5.08 & Rule 8.11 guidance.',
    ],
    spotlight: { selector: '[data-spotlight="portal-nav"]', label: 'Tap here to check Portal rules' },
  },
};

export function SmartHelper({
  nudge,
  spotlight,
  onSetSpotlight,
  onDismiss,
  onTurnOffHints,
  onOpenLawLibrary,
}: SmartHelperProps) {
  const [expandedScreen, setExpandedScreen] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const expanded = Boolean(nudge && expandedScreen === nudge.screen);

  useEffect(() => {
    if (!spotlight) return;

    const el = document.querySelector(spotlight.selector) as HTMLElement | null;
    if (!el) return;

    el.classList.add('spotlight-ring');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const updatePosition = () => {
      const rect = el.getBoundingClientRect();
      setTooltipPos({
        top: Math.max(12, rect.top - 38),
        left: Math.min(window.innerWidth - 240, Math.max(12, rect.left)),
      });
    };
    const rafId = window.requestAnimationFrame(updatePosition);
    // The smooth scroll is still moving after the first measurement
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    window.addEventListener('resize', updatePosition);

    const handleClear = () => {
      setTooltipPos(null);
      onSetSpotlight(null);
    };

    const timer = window.setTimeout(() => {
      window.addEventListener('pointerdown', handleClear, { once: true });
    }, 80);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', handleClear);
      window.removeEventListener('scroll', updatePosition, { capture: true });
      window.removeEventListener('resize', updatePosition);
      el.classList.remove('spotlight-ring');
    };
  }, [spotlight, onSetSpotlight]);

  const guide = nudge ? GUIDE_CONTENT[nudge.screen] ?? GUIDE_CONTENT.bundle : null;

  return (
    <>
      {spotlight && tooltipPos && (
        <div
          className="spotlight-tooltip"
          style={{ top: tooltipPos.top, left: tooltipPos.left }}
          role="status"
        >
          ↓ {spotlight.label}
        </div>
      )}

      {nudge && guide && (
        <aside className="smart-helper-card" role="complementary" aria-label="Helpful hint">
          <div className="smart-helper-title">
            <span>
              <Sparkles size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Need a hand?
            </span>
            <button
              type="button"
              className="btn btn-icon"
              onClick={onDismiss}
              aria-label="Close hint"
            >
              <X size={13} />
            </button>
          </div>
          <p className="smart-helper-msg">{guide.message}</p>

          {expanded && (
            <ol className="smart-helper-guide">
              {guide.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}

          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setExpandedScreen(nudge.screen);
                onSetSpotlight(guide.spotlight);
              }}
            >
              <HelpCircle size={13} /> Show me
            </button>
            <button type="button" className="btn" onClick={onOpenLawLibrary}>
              Law Library
            </button>
            <button type="button" className="btn" onClick={onDismiss}>
              Not now
            </button>
            <button type="button" className="btn" onClick={onTurnOffHints}>
              Turn off hints
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
