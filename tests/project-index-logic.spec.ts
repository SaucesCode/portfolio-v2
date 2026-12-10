import { expect, test } from '@playwright/test';
import { projects } from '../src/data/projects';
import { contrastRatio } from '../src/lib/contrast';
import { activeAfterFilter, dialCounts, sideOf, visibleProjects } from '../src/lib/project-index';

test.describe('Project index logic', () => {
  test('every project has an index palette that passes 4.5:1', () => {
    for (const p of projects) expect(contrastRatio(p.index.bg, p.index.ink), p.slug).toBeGreaterThanOrEqual(4.5);
  });

  test('contrast of black on white is 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1);
  });

  test('the dial counts', () => {
    expect(dialCounts(projects)).toEqual({ all: 12, software: 7, web: 5 });
  });

  test('experiments sit on the systems side', () => {
    expect(sideOf(projects.find((p) => p.slug === 'page-fishing')!)).toBe('software');
  });

  test('filtering keeps the data order', () => {
    expect(visibleProjects(projects, 'web').map((p) => p.slug)).toEqual([
      'thread-and-form',
      'this-site',
      'kinetix-athletics',
      'valence-capital',
      'nexus-ai',
    ]);
    expect(visibleProjects(projects, 'all')).toHaveLength(projects.length);
  });

  test('a filter that hides the active project falls back to the first visible', () => {
    expect(activeAfterFilter(projects, 'web', 'quickaid')).toBe('thread-and-form');
    expect(activeAfterFilter(projects, 'software', 'quickaid')).toBe('quickaid');
  });
});
