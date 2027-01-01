import { GUIDE_ARTICLES } from '../pages/guidesData';
import { START_PATHWAYS } from '../pages/startData';
import { VALID_NAV_TABS, type NavTabId } from './navTabs';

export { VALID_NAV_TABS, type NavTabId };

export interface GuideSummary {
  slug: string;
  title: string;
  description: string;
  readTime: string;
  targetTab: NavTabId;
  ctaLabel: string;
}

export const GUIDE_SUMMARIES: readonly GuideSummary[] = GUIDE_ARTICLES.map((article) => ({
  slug: article.slug,
  title: article.title,
  description: article.metaDescription,
  readTime: article.readTime,
  targetTab: article.targetTab,
  ctaLabel: article.ctaLabel,
}));

export type RouteMatch =
  | { kind: 'landing' }
  | { kind: 'app'; tab?: NavTabId; sample: boolean }
  | { kind: 'guides'; slug?: string; notFound?: boolean }
  | { kind: 'start'; slug?: string; notFound?: boolean }
  | { kind: 'support' }
  | { kind: 'programs' }
  | { kind: 'privacy' };

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window || '__TAURI__' in window;
}

export function normalizePathname(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function parseRoute(pathname: string, search = '', isTauri = false): RouteMatch {
  const path = normalizePathname(pathname);
  const params = new URLSearchParams(search);
  const rawTab = params.get('tab') as NavTabId | null;
  const tab = rawTab && VALID_NAV_TABS.has(rawTab) ? rawTab : undefined;
  const sample = params.get('sample') === '1';

  if (path === '/app' || (isTauri && path === '/')) {
    return { kind: 'app', tab, sample };
  }

  if (path === '/support') {
    return { kind: 'support' };
  }

  if (path === '/programs') {
    return { kind: 'programs' };
  }

  if (path === '/privacy') {
    return { kind: 'privacy' };
  }

  if (path === '/start') {
    return { kind: 'start' };
  }

  if (path.startsWith('/start/')) {
    const slug = path.slice('/start/'.length).trim();
    return START_PATHWAYS.some((p) => p.slug === slug)
      ? { kind: 'start', slug }
      : { kind: 'start', slug, notFound: true };
  }

  if (path === '/guides') {
    return { kind: 'guides' };
  }

  if (path.startsWith('/guides/')) {
    const slug = path.slice('/guides/'.length).trim();
    if (slug && GUIDE_ARTICLES.some((g) => g.slug === slug)) {
      return { kind: 'guides', slug };
    }
    return { kind: 'guides', slug: slug || undefined, notFound: true };
  }

  return { kind: 'landing' };
}

export function navigateTo(to: string): void {
  if (typeof window === 'undefined') return;
  const url = new URL(to, window.location.origin);
  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) {
    window.history.pushState(null, '', next);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}
