import { expect, test, type Locator, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';
import { closingPalette } from '../src/lib/scroll-index/lines';

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const kinetix = projects.find((p) => p.slug === 'kinetix-athletics')!.index;
const bar = (page: Page) => page.getByRole('navigation', { name: 'Site' });
const panels = {
  'Start a project': (page: Page) => bar(page).getByRole('link', { name: 'Start a project', exact: true }).click(),
  'Ask about my work': (page: Page) => bar(page).getByRole('button', { name: 'Ask about my work' }).click(),
} as const;

async function toBand(page: Page, key: string) {
  await page.locator(`[data-line="${key}"] [data-line-name]`).evaluate((el) => {
    const r = el.getBoundingClientRect();
    scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
  });
  await expect(page.locator(`[data-line="${key}"]`)).toHaveAttribute('data-active', '');
}

/** WCAG contrast between the panel's text colour and its background. */
const contrast = (panel: Locator) =>
  panel.evaluate((el) => {
    const parse = (c: string) => c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const [R, G, B] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    };
    const style = getComputedStyle(el);
    const [a, b] = [lum(parse(style.color)), lum(parse(style.backgroundColor))].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });

for (const [name, open] of Object.entries(panels)) {
  test.describe(name, () => {
    test('opens as a panel on the right edge, full height, full screen on phones', async ({ page, isMobile }) => {
      await page.goto('/work/sentinel-fs');
      await open(page);
      const panel = page.getByRole('dialog', { name });
      await expect(panel).toBeVisible();
      await expect(panel).toHaveCSS('transform', 'none');
      const box = (await panel.boundingBox())!;
      const view = page.viewportSize()!;
      expect(Math.round(box.x + box.width)).toBe(view.width);
      expect(Math.round(box.height)).toBe(view.height);
      if (isMobile) expect(Math.round(box.width)).toBe(view.width);
      else expect(box.width).toBeLessThan(view.width * 0.6);
      await expect(panel).toHaveCSS('border-radius', '0px');
    });

    test('wears the active line’s colours on the homepage, and reads clearly', async ({ page }) => {
      await page.goto('/');
      await toBand(page, 'service:wordpress');
      await open(page);
      const panel = page.getByRole('dialog', { name });
      await expect(panel).toHaveCSS('background-color', rgb(kinetix.bg));
      await expect(panel).toHaveCSS('color', rgb(kinetix.ink));
      await page.keyboard.press('Escape');
      await toBand(page, 'about');
      await open(page);
      await expect(panel).toHaveCSS('background-color', rgb(closingPalette.bg));
      expect(await contrast(panel)).toBeGreaterThanOrEqual(4.5);
    });

    test('its title is set in the index’s wide capitals and Close is a word', async ({ page }) => {
      await page.goto('/work/sentinel-fs');
      await open(page);
      const panel = page.getByRole('dialog', { name });
      await expect(panel.getByRole('heading', { name })).toHaveCSS('text-transform', 'uppercase');
      await expect(panel.getByRole('heading', { name })).toHaveCSS('font-stretch', '125%');
      await expect(panel.getByRole('button', { name: 'Close', exact: true })).toHaveText('Close');
      expect(await contrast(panel)).toBeGreaterThanOrEqual(4.5);
    });
  });
}

test('the needs are numbered index rows, and the chosen one is filled', async ({ page }) => {
  await page.goto('/work/sentinel-fs');
  await panels['Start a project'](page);
  const panel = page.getByRole('dialog', { name: 'Start a project' });
  const rows = panel.locator('label:has(input[type="radio"])');
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toContainText('01');
  await expect(panel.getByRole('radio', { name: 'A WordPress site', exact: true })).toHaveCount(1);
  await panel.getByRole('radio', { name: 'A WordPress site', exact: true }).check({ force: true });
  const ink = await panel.evaluate((el) => getComputedStyle(el).color);
  await expect(rows.nth(1)).toHaveCSS('background-color', ink);
  for (const control of [rows.first(), panel.getByRole('textbox', { name: 'Tell me about it' }), panel.getByRole('button', { name: 'Send to James' })]) {
    await expect(control).toHaveCSS('border-radius', '0px');
  }
});

test('the suggestions are rows, and Ask is a solid block', async ({ page }) => {
  await page.goto('/work/sentinel-fs');
  await panels['Ask about my work'](page);
  const panel = page.getByRole('dialog', { name: 'Ask about my work' });
  const suggestion = panel.getByRole('button', { name: 'What can you build for my business?' });
  await expect(suggestion).toHaveCSS('border-radius', '0px');
  const box = (await suggestion.boundingBox())!;
  const body = (await panel.boundingBox())!;
  expect(box.width, 'a suggestion runs the width of the panel').toBeGreaterThan(body.width * 0.7);
  const ink = await panel.evaluate((el) => getComputedStyle(el).color);
  await expect(panel.getByRole('button', { name: 'Ask', exact: true })).toHaveCSS('background-color', ink);
});
