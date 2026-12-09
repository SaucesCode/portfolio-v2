import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';
import { site } from '../src/data/site';
import { J_BODY } from '../src/lib/icon';
import { closingPalette, processPalettes } from '../src/lib/scroll-index/lines';

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const nav = (page: Page) => page.getByRole('navigation', { name: 'Site' });
const wordmark = (page: Page) => nav(page).getByRole('link', { name: site.name });
const ask = (page: Page) => nav(page).getByRole('button', { name: 'Ask about my work' });
const start = (page: Page) => nav(page).getByRole('link', { name: 'Start a project', exact: true });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
const pages = ['/', '/work', '/work/rowszeins-delight', '/not-a-page'];

test.describe('The navigation', () => {
  for (const path of pages) {
    test(`the bar is a wordmark and two mono links, no pills, on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(wordmark(page)).toBeVisible();
      await expect(wordmark(page)).toHaveCSS('font-stretch', '125%');
      await expect(wordmark(page)).toHaveAttribute('aria-haspopup', 'dialog');
      for (const control of [ask(page), start(page)]) {
        await expect(control).toBeVisible();
        await expect(control).toHaveCSS('font-family', /Plex Mono|plex/i);
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
      await expect(page.locator('[class*="pill" i]')).toHaveCount(0);
      await expect(page.getByRole('banner')).toHaveCount(0);
      await expect(start(page)).toHaveAttribute('href', new RegExp(`^mailto:${site.email}`));
    });
  }

  test('the bar fits without overlap down to 320px', async ({ page }) => {
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/work');
      await expect(wordmark(page)).toHaveText(new RegExp(`^${site.name}$`, 'i'), { useInnerText: true });
      const spill = await wordmark(page).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(spill, `the wordmark keeps inside its own box at ${width}px`).toBeLessThanOrEqual(1);
      const boxes = await Promise.all([wordmark(page), ask(page), start(page)].map(async (c) => (await c.boundingBox())!));
      const sorted = [...boxes].sort((a, b) => a.x - b.x);
      for (const b of boxes) expect(b.x + b.width, `inside the screen at ${width}px`).toBeLessThanOrEqual(width);
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i].x, `no overlap at ${width}px`).toBeGreaterThanOrEqual(sorted[i - 1].x + sorted[i - 1].width);
      }
    }
  });

  test('Ask opens the assistant and Start a project opens the form', async ({ page }) => {
    await page.goto('/work');
    await start(page).click();
    await expect(page.getByRole('dialog', { name: 'Start a project' })).toBeVisible();
    await page.keyboard.press('Escape');
    await ask(page).click();
    await expect(page.getByRole('dialog', { name: 'Ask about my work' })).toBeVisible();
  });

  test('the wordmark opens the index menu, focus is trapped, Escape restores focus', async ({ page }) => {
    await page.goto('/');
    await expect(wordmark(page)).toHaveAttribute('aria-expanded', 'false');
    await wordmark(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(wordmark(page)).toHaveAttribute('aria-expanded', 'true');
    const links = menu(page).getByRole('link');
    await expect(links).toHaveText(['Work', 'Services', 'Process', 'About', 'Contact']);
    for (const stroke of await links.evaluateAll((els) => els.map((el) => getComputedStyle(el).webkitTextStrokeColor))) {
      expect(stroke, 'every line is drawn in outline').not.toBe('rgba(0, 0, 0, 0)');
    }
    await expect(menu(page).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '#index');
    for (const id of ['services', 'process', 'about', 'contact']) {
      await expect(menu(page).getByRole('link', { name: new RegExp(`^${id}$`, 'i') })).toHaveAttribute('href', `#${id}`);
    }
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]')), `tab ${i + 1} stays in the menu`).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(wordmark(page)).toBeFocused();
  });

  test('the Close button closes the menu and returns focus', async ({ page }) => {
    await page.goto('/work');
    await wordmark(page).click();
    await menu(page).getByRole('button', { name: 'Close' }).click();
    await expect(menu(page)).toBeHidden();
    await expect(wordmark(page)).toBeFocused();
  });

  test('away from the homepage the menu leads home, to the work page and back to the sections', async ({ page }) => {
    await page.goto('/work/rowszeins-delight');
    await wordmark(page).click();
    await expect(menu(page).getByRole('link')).toHaveText(['Home', 'Work', 'Services', 'Process', 'About', 'Contact']);
    await expect(menu(page).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(menu(page).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/work');
    await expect(menu(page).getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/#services');
    await expect(menu(page).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
  });

  test('the menu takes each destination’s colours', async ({ page }) => {
    await page.goto('/');
    await wordmark(page).click();
    await menu(page).getByRole('link', { name: 'Process' }).focus();
    await expect(menu(page)).toHaveCSS('background-color', rgb(processPalettes[0].bg));
    await menu(page).getByRole('link', { name: 'About' }).focus();
    await expect(menu(page)).toHaveCSS('background-color', rgb(closingPalette.bg));
    await menu(page).getByRole('link', { name: 'Work' }).focus();
    await expect(menu(page)).toHaveCSS('background-color', rgb(projects[0].index.bg));
  });

  test('pointing at a line fills it and colours the menu', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Hover is checked on desktop.');
    await page.goto('/');
    await wordmark(page).click();
    await menu(page).getByRole('link', { name: 'Process' }).hover();
    await expect(menu(page)).toHaveCSS('background-color', rgb(processPalettes[0].bg));
    await expect(menu(page).getByRole('link', { name: 'Process' })).toHaveAttribute('data-pointed', '');
  });

  test('menu links land on their sections', async ({ page }) => {
    await page.goto('/');
    await wordmark(page).click();
    await menu(page).getByRole('link', { name: 'Services' }).click();
    await expect(menu(page)).toBeHidden();
    await expect(page.locator('#services')).toBeInViewport();

    await page.goto('/work/rowszeins-delight');
    await wordmark(page).click();
    await menu(page).getByRole('link', { name: 'Process' }).click();
    await expect(page).toHaveURL(/\/#process$/);
    await expect(page.locator('#process')).toBeInViewport();
  });

  test('on the homepage the bar takes the active line’s ink', async ({ page }) => {
    await page.goto('/');
    await expect(wordmark(page)).toHaveCSS('color', rgb(projects[0].index.ink));
    await page.locator('[data-line="service:wordpress"] [data-line-name]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
    });
    await expect(wordmark(page)).toHaveCSS('color', rgb(projects.find((p) => p.slug === 'kinetix-athletics')!.index.ink));
  });

  test('on the homepage the bar takes the active line’s colours once the page scrolls', async ({ page }) => {
    await page.goto('/');
    await expect(nav(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.locator('[data-line="service:wordpress"] [data-line-name]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
    });
    await expect(nav(page)).toHaveCSS('background-color', rgb(projects.find((p) => p.slug === 'kinetix-athletics')!.index.bg));
  });

  test('off the homepage the bar takes the page colour once the page scrolls', async ({ page }) => {
    await page.goto('/work');
    await expect(nav(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' }));
    await expect(nav(page)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });
});

test.describe('The icon', () => {
  const iconHref = (page: Page) => page.locator('link[rel="icon"]').first().getAttribute('href');

  test('the static icons are the J', async ({ request }) => {
    const svg = await (await request.get('/icon.svg')).text();
    expect(svg).toContain(J_BODY);
    expect(svg, 'no background square').not.toContain('<rect');
    const png = await (await request.get('/apple-icon.png')).body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], 'width and height from the PNG header').toEqual([180, 180]);
  });

  test('the tab icon follows the active line on the homepage', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-line="service:wordpress"] [data-line-name]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
    });
    await expect.poll(() => iconHref(page)).toMatch(/^data:image\/svg\+xml,/);
    expect(await iconHref(page)).toContain(encodeURIComponent('#e4f06a'));
  });

  test('case studies keep the static icon', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => iconHref(page)).toMatch(/^data:/);
    await page.goto('/work/rowszeins-delight');
    await expect(page.locator('link[rel="icon"][href^="data:"]')).toHaveCount(0);
    expect(await iconHref(page)).toMatch(/^\/icon\.svg/);
  });
});

test.describe('The navigation without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the wordmark links home', async ({ page }) => {
    await page.goto('/work');
    await expect(wordmark(page)).toHaveAttribute('href', '/');
    await wordmark(page).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
