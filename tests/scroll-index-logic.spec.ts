import { expect, test } from '@playwright/test';
import { iconSvg, J_PATH } from '../src/lib/icon';

test.describe('Scroll index logic', () => {
  test('icon svg is a square with the J cut out', () => {
    const svg = iconSvg('#f3d9de', '#3a1420');
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain('#f3d9de');
    expect(svg).toContain('#3a1420');
    expect(svg).toContain(J_PATH);
  });
});
