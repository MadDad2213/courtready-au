import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseRoute, VALID_NAV_TABS } from '../site/router';
import { isPortalClosed, parseProgress, START_PATHWAYS, stepKey } from './startData';

describe('Start Here steps', () => {
  it('routes the chooser and every pathway, and marks unknown ones not found', () => {
    expect(parseRoute('/start')).toEqual({ kind: 'start' });
    for (const { slug } of START_PATHWAYS) {
      expect(parseRoute(`/start/${slug}/`)).toEqual({ kind: 'start', slug });
    }
    expect(parseRoute('/start/nope')).toEqual({ kind: 'start', slug: 'nope', notFound: true });
  });

  it('has unique steps, a review date and an official source for each pathway', () => {
    for (const p of START_PATHWAYS) {
      const ids = p.steps.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(p.lastReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.sources.length).toBeGreaterThan(0);
      expect(ids).toContain('advice');
    }
  });

  it('links only to official court sites, phone numbers and pages that exist here', () => {
    const hrefs = START_PATHWAYS.flatMap((p) => [
      ...p.sources.map((l) => l.href),
      ...p.steps.flatMap((s) => [
        ...(s.links ?? []).map((l) => l.href),
        ...(s.items ?? []).flatMap((i) => (i.href ? [i.href] : [])),
      ]),
    ]);
    for (const href of hrefs) {
      if (!href.startsWith('/')) {
        expect(href).toMatch(/^(tel:\d+|https:\/\/www\.(fcfcoa|comcourts)\.gov\.au\/)/);
        continue;
      }
      const url = new URL(href, 'https://example.test');
      const route = parseRoute(url.pathname, url.search);
      expect(route.kind).not.toBe('landing');
      expect('notFound' in route).toBe(false);
      const tab = url.searchParams.get('tab');
      if (tab) expect(VALID_NAV_TABS.has(tab as never)).toBe(true);
    }
  });

  it('lists every pathway in the sitemap', () => {
    const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
    for (const { slug } of START_PATHWAYS) expect(sitemap).toContain(`/start/${slug}</loc>`);
  });

  it('keeps valid ticks and ignores damaged or outdated ones', () => {
    const key = stepKey('children', 'forms');
    expect([...parseProgress(JSON.stringify([key, 'children/removed', 4]))]).toEqual([key]);
    for (const raw of [null, '', '{bad', '{"a":1}', 'null']) {
      expect(parseProgress(raw).size).toBe(0);
    }
  });

  it('stops showing the portal closure at 9am AEDT on 7 January 2027', () => {
    expect(isPortalClosed(Date.parse('2027-01-07T08:59:00+11:00'))).toBe(true);
    expect(isPortalClosed(Date.parse('2027-01-07T09:00:00+11:00'))).toBe(false);
  });
});
