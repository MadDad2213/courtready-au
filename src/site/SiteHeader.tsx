import { LogOut } from 'lucide-react';
import { SiteLink } from './SiteLink';

interface SiteHeaderProps {
  subtitle: string;
  activeRoute: 'home' | 'guides' | 'support' | 'programs';
  showQuickExit?: boolean;
}

function handleQuickExit() {
  window.location.replace('https://www.bom.gov.au/');
}

export function SiteHeader({ subtitle, activeRoute, showQuickExit = false }: SiteHeaderProps) {
  return (
    <>
      <a className="site-skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="site-container site-header-inner">
          <SiteLink to="/" className="site-brand">
            <span className="site-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <line x1="12" y1="3" x2="12" y2="21" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="4" y1="8" x2="20" y2="8" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M4 8 Q2.5 12 4 14 Q5.5 12 4 8Z" fill="none" stroke="#FDBA74" strokeWidth="1.2" strokeLinejoin="round"/>
                <path d="M20 8 Q18.5 12 20 14 Q21.5 12 20 8Z" fill="none" stroke="#FDBA74" strokeWidth="1.2" strokeLinejoin="round"/>
                <line x1="9" y1="21" x2="15" y2="21" stroke="#FDBA74" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="12" cy="3" r="1.2" fill="#FDBA74"/>
              </svg>
            </span>
            <span>
              <span className="site-brand-title">CourtReady AU</span>
              <span className="site-brand-sub">{subtitle}</span>
            </span>
          </SiteLink>

          <nav className="site-nav" aria-label="Primary navigation">
            <SiteLink
              to="/"
              className={`site-nav-link ${activeRoute === 'home' ? 'active' : ''}`}
              aria-current={activeRoute === 'home' ? 'page' : undefined}
            >
              Home
            </SiteLink>
            <SiteLink
              to="/guides"
              className={`site-nav-link ${activeRoute === 'guides' ? 'active' : ''}`}
              aria-current={activeRoute === 'guides' ? 'page' : undefined}
            >
              Guides
            </SiteLink>
            <SiteLink
              to="/programs"
              className={`site-nav-link ${activeRoute === 'programs' ? 'active' : ''}`}
              aria-current={activeRoute === 'programs' ? 'page' : undefined}
            >
              Programs
            </SiteLink>
            <SiteLink
              to="/support"
              className={`site-nav-link ${activeRoute === 'support' ? 'active' : ''}`}
              aria-current={activeRoute === 'support' ? 'page' : undefined}
            >
              Crisis &amp; Support
            </SiteLink>
            <SiteLink to="/app" className="site-btn site-btn-primary">
              Open App — Free
            </SiteLink>
            {showQuickExit && (
              <button
                type="button"
                className="site-btn site-btn-exit"
                onClick={handleQuickExit}
                title="Leave this page immediately"
              >
                <LogOut size={15} aria-hidden="true" /> Quick Exit
              </button>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}
