import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { projects } from '../src/data/projects';
import { services } from '../src/data/services';
import { blend, contrastRatio, luminance } from '../src/lib/contrast';
import { parseContributions } from '../src/lib/github/contributions';
import { appleIconSvg, iconSvg, J_BODY, J_CAP } from '../src/lib/icon';
import { closingPalette, indexLine, lineByKey, menuPalette, pageLines, processPalettes, REST_OPACITY } from '../src/lib/scroll-index/lines';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

test.describe('Scroll index logic', () => {
  test('the tab icon is the sliced J on no ground, drawn for light and dark tabs', () => {
    const svg = iconSvg();
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain(J_CAP);
    expect(svg).toContain(J_BODY);
    expect(svg).not.toContain('<rect');
    expect(svg).toContain('@media (prefers-color-scheme:dark)');
    expect(svg).toContain('#141619');
    expect(svg).toContain('#e3e4df');
  });

  test('live, the cap takes the line colour, outlined only where it would fade into the tab', () => {
    const pale = iconSvg('#f3d9de');
    expect(pale).toContain('fill:#f3d9de');
    expect(pale, 'pale cap on a light tab').toContain('stroke:#141619');
    expect(pale, 'pale cap on a dark tab stands out alone').not.toContain('stroke:#e3e4df');
    const deep = iconSvg('#1c1e2e');
    expect(deep).not.toContain('stroke:#141619');
    expect(deep, 'deep cap on a dark tab').toContain('stroke:#e3e4df');
    expect(deep, 'the outline is kept inside the cap').toContain('clip-path');
  });

  test('the touch icon sits on the site dark with room around the J', () => {
    const svg = appleIconSvg();
    expect(svg).toContain('<rect width="32" height="32" fill="#141619"/>');
    expect(svg).toContain(J_BODY);
    expect(svg).toMatch(/scale\(0\.\d+\)/);
  });

  test('every line palette passes 4.5:1, and 4.5:1 for details at rest', () => {
    for (const line of pageLines) {
      const { bg, ink } = line.palette;
      expect(contrastRatio(bg, ink), line.key).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(bg, blend(ink, bg, REST_OPACITY)), `${line.key} at rest`).toBeGreaterThanOrEqual(4.5);
    }
    for (const project of projects) {
      const { bg, ink } = indexLine(project).palette;
      expect(contrastRatio(bg, blend(ink, bg, REST_OPACITY)), `${project.slug} at rest`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('process palettes step from light toward the closing dark', () => {
    expect(processPalettes).toHaveLength(5);
    const steps = processPalettes.map((p) => luminance(p.bg));
    for (let i = 1; i < steps.length; i++) expect(steps[i], `stop ${i}`).toBeLessThan(steps[i - 1]);
    for (const step of steps) expect(luminance(closingPalette.bg)).toBeLessThan(step);
  });

  test('closing palette is the same in both schemes', () => {
    expect(closingPalette).toEqual({ bg: '#141619', ink: '#e3e4df' });
  });

  test('consecutive service lines never share a colour or a face', () => {
    const lines = pageLines.filter((l) => l.section === 'services');
    expect(lines).toHaveLength(services.length);
    for (let i = 1; i < lines.length; i++) {
      expect(lines[i].palette.bg).not.toBe(lines[i - 1].palette.bg);
      expect(lines[i].face).not.toEqual(lines[i - 1].face);
    }
  });

  test('every service lead is one of its examples, listed first', () => {
    expect(services.map((s) => s.lead)).toEqual(['rowszeins-delight', 'portfolio-cms', 'kinetix-athletics', 'valence-capital']);
    for (const service of services) expect(service.examples[0], service.id).toBe(service.lead);
  });

  test('line keys are unique and orders increase', () => {
    const all = [...projects.map(indexLine), ...pageLines];
    expect(new Set(all.map((l) => l.key)).size).toBe(all.length);
    for (let i = 1; i < all.length; i++) expect(all[i].order, all[i].key).toBeGreaterThan(all[i - 1].order);
    expect(pageLines.map((l) => l.key)).toEqual([
      ...services.map((s) => `service:${s.id}`),
      'step:0',
      'step:1',
      'step:2',
      'step:3',
      'step:4',
      'about',
      'contact',
    ]);
    expect(lineByKey('step:2')?.palette).toEqual(processPalettes[2]);
    expect(lineByKey('project:kinetix-athletics')?.palette).toEqual(projects.find((p) => p.slug === 'kinetix-athletics')!.index);
    expect(lineByKey('nope')).toBeUndefined();
  });

  test('menu palettes follow their destinations', () => {
    const given = { bg: '#123456', ink: '#fedcba' };
    const rowszein = projects.find((p) => p.slug === 'rowszeins-delight')!.index;
    expect(menuPalette('work', given)).toEqual(given);
    expect(menuPalette('home', given)).toEqual(given);
    expect(menuPalette('services', given)).toEqual(rowszein);
    expect(menuPalette('process', given)).toEqual(processPalettes[0]);
    expect(menuPalette('about', given)).toEqual(closingPalette);
    expect(menuPalette('contact', given)).toEqual(closingPalette);
  });

  test('blend mixes two colours', () => {
    const mid = channels(blend('#000000', '#ffffff', 0.5));
    for (const c of mid) expect(Math.abs(c - 128)).toBeLessThanOrEqual(1);
    expect(blend('#3a1420', '#f3d9de', 1)).toBe('#3a1420');
  });
});

test.describe('GitHub contributions', () => {
  const fixture = readFileSync('tests/fixtures/github-contributions.html', 'utf8');

  test('parses the public contributions page', () => {
    const data = parseContributions(fixture);
    expect(data.days.length).toBeGreaterThanOrEqual(365);
    expect(data.days.length).toBeLessThanOrEqual(371);
    for (const day of data.days) expect([0, 1, 2, 3, 4]).toContain(day.level);
    const dates = data.days.map((d) => d.date);
    expect(dates).toEqual([...dates].sort());
    const heading = fixture.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)/)![1];
    expect(data.total).toBe(Number(heading.replace(/,/g, '')));
  });

  test('throws on a page it does not recognise', () => {
    expect(() => parseContributions('<html></html>')).toThrow('Unrecognised contributions page');
  });
});
