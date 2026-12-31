import { describe, expect, it } from 'vitest';
import {
  BACKUP_LOCAL_STORAGE_KEYS,
  collectBackupLocalData,
  restoreBackupLocalData,
} from '../encryptedBackup';
import {
  entryMatchesProgram,
  PROGRAM_CATEGORIES,
  PROGRAM_JURISDICTIONS,
  PROGRAMS_DIRECTORY,
} from '../data/programsDirectory';
import {
  entryMatchesCategory,
  isClosureActive,
  SUPPORT_CATEGORIES,
  SUPPORT_DIRECTORY,
  SUPPORT_JURISDICTIONS,
} from '../data/supportDirectory';
import {
  filterGuides,
  GUIDE_ARTICLES,
  GUIDE_STAGES,
  getGuideNeighbors,
  getGuidesInOrder,
} from '../pages/guidesData';
import { GUIDE_SUMMARIES, normalizePathname, parseRoute, VALID_NAV_TABS } from './router';

describe('site/router.ts', () => {
  it('normalizes trailing slashes without breaking root', () => {
    expect(normalizePathname('/')).toBe('/');
    expect(normalizePathname('/app/')).toBe('/app');
    expect(normalizePathname('/guides/split-pdf-30mb-comcourts/')).toBe(
      '/guides/split-pdf-30mb-comcourts',
    );
  });

  it('routes / to landing in browser and /app in Tauri', () => {
    expect(parseRoute('/', '', false)).toEqual({ kind: 'landing' });
    expect(parseRoute('/', '', true)).toEqual({
      kind: 'app',
      tab: undefined,
      sample: false,
    });
  });

  it('parses /app query params safely and ignores invalid tabs', () => {
    expect(parseRoute('/app', '?tab=portal&sample=1', false)).toEqual({
      kind: 'app',
      tab: 'portal',
      sample: true,
    });
    expect(parseRoute('/app', '?tab=not_a_real_tab', false)).toEqual({
      kind: 'app',
      tab: undefined,
      sample: false,
    });
  });

  it('routes /guides and known guide slugs, marking unknown slugs notFound', () => {
    expect(parseRoute('/guides', '', false)).toEqual({ kind: 'guides' });
    const first = GUIDE_SUMMARIES[0];
    expect(parseRoute(`/guides/${first.slug}`, '', false)).toEqual({
      kind: 'guides',
      slug: first.slug,
    });
    expect(parseRoute('/guides/unknown-guide', '', false)).toEqual({
      kind: 'guides',
      slug: 'unknown-guide',
      notFound: true,
    });
  });

  it('keeps guide summaries and full guide articles in sync with valid target tabs and review metadata', () => {
    expect(GUIDE_ARTICLES.map((g) => g.slug)).toEqual(GUIDE_SUMMARIES.map((g) => g.slug));
    const slugSet = new Set(GUIDE_ARTICLES.map((g) => g.slug));
    const stageSet = new Set(GUIDE_STAGES.map((s) => s.id));
    for (const article of GUIDE_ARTICLES) {
      expect(article.sections.length).toBeGreaterThan(0);
      expect(article.lastReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(article.disclaimer.length).toBeGreaterThan(0);
      expect(VALID_NAV_TABS.has(article.targetTab)).toBe(true);
      expect(stageSet.has(article.stage)).toBe(true);
      const sectionIds = new Set(article.sections.map((s) => s.id));
      expect(sectionIds.size).toBe(article.sections.length);
      for (const rel of article.relatedSlugs) {
        expect(slugSet.has(rel)).toBe(true);
      }
    }
  });

  it('orders guides chronologically, computes prev/next neighbors, and filters by stage or search', () => {
    const ordered = getGuidesInOrder();
    expect(ordered).toHaveLength(10);
    expect(ordered.map((g) => g.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const firstNeighbors = getGuideNeighbors(ordered[0].slug);
    expect(firstNeighbors.prev).toBeUndefined();
    expect(firstNeighbors.next?.slug).toBe(ordered[1].slug);

    const middleNeighbors = getGuideNeighbors(ordered[4].slug);
    expect(middleNeighbors.prev?.slug).toBe(ordered[3].slug);
    expect(middleNeighbors.next?.slug).toBe(ordered[5].slug);

    const lastNeighbors = getGuideNeighbors(ordered[9].slug);
    expect(lastNeighbors.prev?.slug).toBe(ordered[8].slug);
    expect(lastNeighbors.next).toBeUndefined();

    expect(filterGuides('filing', '').every((g) => g.stage === 'filing')).toBe(true);
    expect(filterGuides('all', 'harman').some((g) => g.slug === 'harman-undertaking-restricted-documents')).toBe(true);
    expect(filterGuides('all', 'zzzz-nonexistent-keyword')).toHaveLength(0);
  });

  it('routes /support, includes Triple Zero and Crisis & Support, and covers all 8 states/territories', () => {
    expect(parseRoute('/support', '', false)).toEqual({ kind: 'support' });
    expect(SUPPORT_CATEGORIES).toContain('Crisis & Support');
    const national = SUPPORT_DIRECTORY.filter((e) => e.jurisdiction === 'National');
    expect(national).toHaveLength(14);
    expect(national.some((e) => e.id === 'nat-000' && e.phones.includes('000'))).toBe(true);
    for (const j of SUPPORT_JURISDICTIONS) {
      expect(SUPPORT_DIRECTORY.some((e) => e.jurisdiction === j)).toBe(true);
    }
    const firstCanberra = SUPPORT_DIRECTORY.find((e) => e.id === 'act-first-canberra');
    expect(firstCanberra?.phones).toContain('1800 176 468');
    for (const entry of SUPPORT_DIRECTORY) {
      expect(entry.url.startsWith('https://')).toBe(true);
    }
  });

  it('shows all-gender DFV lines across Crisis & Support, Women, and Men filters', () => {
    const respect = SUPPORT_DIRECTORY.find((e) => e.id === 'nat-1800respect');
    const tasFvrrl = SUPPORT_DIRECTORY.find((e) => e.id === 'tas-fvrrl');
    expect(respect).toBeDefined();
    expect(tasFvrrl).toBeDefined();
    for (const entry of [respect!, tasFvrrl!]) {
      expect(entryMatchesCategory(entry, 'Crisis & Support')).toBe(true);
      expect(entryMatchesCategory(entry, 'Women')).toBe(true);
      expect(entryMatchesCategory(entry, 'Men')).toBe(true);
      expect(entryMatchesCategory(entry, 'Legal')).toBe(false);
    }
  });

  it('expires holiday closure notices automatically after closureExpiresAt', () => {
    const qldWls = SUPPORT_DIRECTORY.find((e) => e.id === 'qld-wls');
    expect(qldWls?.closureExpiresAt).toBe('2027-01-04');
    expect(isClosureActive(qldWls!, new Date(2026, 11, 24))).toBe(true);
    expect(isClosureActive(qldWls!, new Date(2027, 0, 5))).toBe(false);
  });

  it('routes /programs, keeps National separate, covers all jurisdictions, and supports multi-tag filtering', () => {
    expect(parseRoute('/programs', '', false)).toEqual({ kind: 'programs' });
    expect(PROGRAM_CATEGORIES).toEqual([
      'All',
      'Parenting & Post-Separation',
      'Supervised Visits (CCS)',
      'AOD / Rehab',
      'Behaviour Change',
      'FDR / Mediation',
    ]);
    for (const j of PROGRAM_JURISDICTIONS) {
      expect(PROGRAMS_DIRECTORY.some((e) => e.jurisdiction === j)).toBe(true);
    }
    const qld = PROGRAMS_DIRECTORY.filter((e) => e.jurisdiction === 'QLD');
    expect(qld.length).toBeGreaterThanOrEqual(5);
    const raq = qld.find((e) => e.id === 'qld-raq');
    expect(raq).toBeDefined();
    expect(entryMatchesProgram(raq!, 'Parenting & Post-Separation')).toBe(true);
    expect(entryMatchesProgram(raq!, 'Supervised Visits (CCS)')).toBe(true);
    expect(entryMatchesProgram(raq!, 'FDR / Mediation')).toBe(true);
    expect(entryMatchesProgram(raq!, 'AOD / Rehab')).toBe(false);
    for (const entry of PROGRAMS_DIRECTORY) {
      expect(entry.url.startsWith('https://')).toBe(true);
      expect(entry.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.programs.length).toBeGreaterThan(0);
    }
  });

  it('routes /privacy', () => {
    expect(parseRoute('/privacy', '', false)).toEqual({ kind: 'privacy' });
    expect(parseRoute('/privacy/', '', false)).toEqual({ kind: 'privacy' });
  });

  it('collects and restores all tool localStorage sections for encrypted backups', () => {
    const map = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };
    map.set('courtready-chronology', '[{"id":"1"}]');
    map.set('courtready-ledger', '[{"id":"2"}]');
    map.set('courtready-prep-pins', '[{"exhibitId":"e1"}]');
    map.set('courtready-prep-checklist', '{"step1":true}');
    map.set('courtready-law-pins', '["rule-508"]');
    map.set('courtready-start-progress', '["children/advice"]');

    const collected = collectBackupLocalData(mockStorage);
    expect(Object.keys(collected).sort()).toEqual([...BACKUP_LOCAL_STORAGE_KEYS].sort());

    map.clear();
    expect(restoreBackupLocalData(undefined, mockStorage)).toBe(0);
    expect(restoreBackupLocalData(collected, mockStorage)).toBe(BACKUP_LOCAL_STORAGE_KEYS.length);
    expect(map.get('courtready-chronology')).toBe('[{"id":"1"}]');
    expect(map.get('courtready-ledger')).toBe('[{"id":"2"}]');
  });
});
