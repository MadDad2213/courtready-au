import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { GUIDE_ARTICLES } from '../pages/guidesData';
import { GuidesPage } from '../pages/GuidesPage';
import { LandingPage } from '../pages/LandingPage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { ProgramsDirectoryPage } from '../pages/ProgramsDirectoryPage';
import { START_PATHWAYS } from '../pages/startData';
import { StartPage } from '../pages/StartPage';
import { SupportDirectoryPage } from '../pages/SupportDirectoryPage';
import { isTauriRuntime, navigateTo, parseRoute, type RouteMatch } from './router';

const App = lazy(() => import('../App').then((m) => ({ default: m.App })));

const DEFAULT_TITLE =
  'CourtReady AU — Free Offline Family Court App Australia | FCFCOA Bundle & Annexure Builder';
const DEFAULT_DESC =
  'Free offline Family Court App for Australia. Build FCFCOA court bundles and tender bundles, run Rule 5.08 checks, add pagination and PDF bookmarks, and split oversized PDFs under 30MB for ComCourts — 100% on-device privacy with zero uploads.';

function getRouteMeta(route: RouteMatch): { title: string; description: string } {
  if (route.kind === 'app') {
    return {
      title: 'CourtReady AU Workspace — Offline FCFCOA Bundle Builder',
      description: DEFAULT_DESC,
    };
  }
  if (route.kind === 'guides') {
    if (route.notFound) {
      return {
        title: 'Guide not found | CourtReady AU',
        description:
          'This guide URL could not be found. Browse all plain-English Australian family court guides on CourtReady AU.',
      };
    }
    if (route.slug) {
      const article = GUIDE_ARTICLES.find((g) => g.slug === route.slug);
      if (article) {
        return {
          title: `${article.title} | CourtReady AU`,
          description: article.metaDescription,
        };
      }
    }
    return {
      title: 'Plain-English Family Court Guides | CourtReady AU',
      description:
        'Plain-English guides for self-represented litigants: splitting PDFs under 30MB for ComCourts, FCFCOA Rule 5.08 limits, annexure labelling, and court prep checklists.',
    };
  }
  if (route.kind === 'start') {
    const pathway = START_PATHWAYS.find((p) => p.slug === route.slug);
    if (pathway) {
      return { title: `${pathway.title} | CourtReady AU`, description: pathway.metaDescription };
    }
    return {
      title: 'Start Here: Lodging With the Family Court | CourtReady AU',
      description:
        'Never lodged anything with the family court before? Plain-English steps for parenting, property, divorce, consent orders and responding to court papers in Australia.',
    };
  }
  if (route.kind === 'support') {
    return {
      title: 'Australian Family Law, Crisis & Support Directory | CourtReady AU',
      description:
        'Verified national and state/territory DFV, crisis, emergency housing, Legal Aid, Women’s Legal Services, ATSILS, and FASS contacts across Australia.',
    };
  }
  if (route.kind === 'programs') {
    return {
      title: 'Australian Family Court Programs & Courses Directory | CourtReady AU',
      description:
        'Verified national and state/territory providers for parenting courses, Children’s Contact Services (CCS), AOD/rehab, behaviour change programs, and FDR mediation.',
    };
  }
  if (route.kind === 'privacy') {
    return {
      title: 'Privacy Policy | CourtReady AU',
      description:
        'How CourtReady AU handles your information: your documents and case details stay on your device, with no account required and no uploads, analytics or tracking.',
    };
  }
  return { title: DEFAULT_TITLE, description: DEFAULT_DESC };
}

export function SiteRouter() {
  const [route, setRoute] = useState<RouteMatch>(() =>
    parseRoute(window.location.pathname, window.location.search, isTauriRuntime()),
  );
  const hasMounted = useRef(false);

  useEffect(() => {
    const sync = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search, isTauriRuntime()));
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    const meta = getRouteMeta(route);
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute('content', meta.description);
    }

    if (hasMounted.current) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const mainEl = document.getElementById('main-content');
      if (mainEl) {
        mainEl.focus({ preventScroll: true });
      }
    } else {
      hasMounted.current = true;
    }
  }, [route]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('courtready-theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        document.documentElement.dataset.theme = savedTheme;
      }
      const savedFont = localStorage.getItem('courtready-font-size');
      if (savedFont === 'large' || savedFont === 'normal') {
        document.documentElement.dataset.font = savedFont;
      }
    } catch {
      // Ignore unavailable storage
    }
  }, []);

  if (route.kind === 'app') {
    return (
      <Suspense
        fallback={
          <div className="empty-state" style={{ padding: '64px 20px', textAlign: 'center' }}>
            Loading offline workspace…
          </div>
        }
      >
        <App
          initialTab={route.tab}
          initialSample={route.sample}
          onNavigateHome={isTauriRuntime() ? undefined : () => navigateTo('/')}
          onNavigateStart={isTauriRuntime() ? undefined : () => navigateTo('/start')}
          onNavigateSupport={isTauriRuntime() ? undefined : () => navigateTo('/support')}
        />
      </Suspense>
    );
  }

  if (route.kind === 'guides') {
    return <GuidesPage slug={route.slug} notFound={route.notFound} />;
  }

  if (route.kind === 'start') {
    return <StartPage slug={route.slug} notFound={route.notFound} />;
  }

  if (route.kind === 'support') {
    return <SupportDirectoryPage />;
  }

  if (route.kind === 'programs') {
    return <ProgramsDirectoryPage />;
  }

  if (route.kind === 'privacy') {
    return <PrivacyPage />;
  }

  return <LandingPage />;
}
