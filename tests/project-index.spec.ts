import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';

const statement = 'James Patrick De Mesa, full-stack software engineer. Systems your business runs on; websites it’s found by.';
const index = (page: Page) => page.locator('#index');
const name = (page: Page, title: string) => index(page).getByRole('list', { name: 'Projects' }).getByRole('link', { name: title, exact: true });
const shownImage = (page: Page) => page.locator('[data-slab] [data-visible] img');
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const byslug = (slug: string) => projects.find((p) => p.slug === slug)!;

test.describe('Project index without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the list, the statement and the first slab face are in the HTML', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(statement);
    const rows = index(page).getByRole('list', { name: 'Projects' }).getByRole('listitem');
    await expect(rows).toHaveCount(projects.length);
    for (const project of projects) {
      const row = rows.filter({ has: page.getByRole('link', { name: project.title, exact: true }) });
      await expect(row).toHaveCount(1);
      await expect(row.locator('[data-meta]')).toContainText(String(project.year));
      if (project.caseStudy) await expect(name(page, project.title)).toHaveAttribute('href', project.caseStudy);
      else await expect(name(page, project.title)).toHaveAttribute('href', `/#work-${project.slug}`);
    }
    await expect(shownImage(page)).toHaveAttribute('src', /sentinel-fs/);
  });
});

test('the index opens on SentinelFS in its own dark theme, with its release one click away', async ({ page, request }) => {
  const sentinel = byslug('sentinel-fs');
  expect(projects[0], 'SentinelFS leads the list').toBe(sentinel);
  expect(sentinel.index).toEqual({ bg: '#111214', ink: '#eceef2' });
  expect(sentinel.links.map((link) => link.href)).toEqual([
    'https://github.com/SaucesCode/sentinel-organizer/releases/latest',
    'https://github.com/SaucesCode/sentinel-organizer',
  ]);
  for (const shot of [sentinel.poster, sentinel.slabBack!]) expect((await request.get(shot.src)).ok(), shot.src).toBe(true);
  await page.goto('/');
  const first = index(page).getByRole('list', { name: 'Projects' }).getByRole('listitem').first();
  await expect(first.getByRole('link', { name: 'SentinelFS', exact: true })).toBeVisible();
  await expect(page.locator('main')).toHaveCSS('background-color', rgb('#111214'));
});

test.describe('Project index', () => {
  test('hovering a name makes it active: colours, slab and fill follow', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Phones activate by scrolling.');
    await page.goto('/');
    await name(page, 'QuickAid').hover();
    await expect(index(page)).toHaveAttribute('data-active', 'quickaid');
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(byslug('quickaid').index.bg));
    await expect(shownImage(page)).toHaveAttribute('src', /quickaid/);
    await expect(name(page, 'QuickAid')).toHaveAttribute('aria-current', 'true');
  });

  test('keyboard focus and the arrow keys activate names', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Keyboard use is checked on desktop.');
    await page.goto('/');
    await name(page, 'Thread & Form').focus();
    await expect(index(page)).toHaveAttribute('data-active', 'thread-and-form');
    await page.keyboard.press('ArrowDown');
    await expect(name(page, 'QuickAid')).toBeFocused();
    await expect(index(page)).toHaveAttribute('data-active', 'quickaid');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    const twoUp = projects[projects.findIndex((p) => p.slug === 'quickaid') - 2];
    await expect(name(page, twoUp.title)).toBeFocused();
  });

  test('the dial counts, filters, and hands the active project to the first visible one', async ({ page }) => {
    await page.goto('/');
    const dial = page.getByRole('radiogroup', { name: 'Show systems, everything, or websites' });
    const websites = projects.filter((p) => p.category === 'web').length;
    await expect(dial.getByRole('radio', { name: /SYSTEMS/ })).toContainText(String(projects.length - websites));
    await expect(dial.getByRole('radio', { name: /ALL/ })).toContainText(String(projects.length));
    await expect(dial.getByRole('radio', { name: /WEBSITES/ })).toContainText(String(websites));
    await expect(dial.getByRole('radio', { name: /ALL/ })).toHaveAttribute('aria-checked', 'true');

    await dial.getByRole('radio', { name: /WEBSITES/ }).click();
    await expect(dial.getByRole('radio', { name: /WEBSITES/ })).toHaveAttribute('aria-checked', 'true');
    for (const project of projects) {
      const row = index(page).locator(`li[data-slug="${project.slug}"]`);
      if (project.category === 'web') await expect(row).toBeVisible();
      else await expect(row).toBeHidden();
    }
    await expect(index(page)).toHaveAttribute('data-active', projects.find((p) => p.category === 'web')!.slug);
    await expect(index(page)).toHaveAttribute('data-filter', 'web');

    await dial.getByRole('radio', { name: /WEBSITES/ }).focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(dial.getByRole('radio', { name: /SYSTEMS/ })).toHaveAttribute('aria-checked', 'true');
    await expect(dial.getByRole('radio', { name: /SYSTEMS/ })).toBeFocused();
    await expect(index(page)).toHaveAttribute('data-active', projects.find((p) => p.category !== 'web')!.slug);
  });

  test('dragging the needle past a stop selects it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Drag is checked with a mouse.');
    await page.goto('/');
    const face = page.locator('[data-dial-face]');
    const box = (await face.boundingBox())!;
    const pivot = { x: box.x + box.width / 2, y: box.y + box.height * (140 / 150) };
    await page.mouse.move(pivot.x, pivot.y - 100);
    await page.mouse.down();
    await page.mouse.move(pivot.x + 90, pivot.y - 50, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByRole('radio', { name: /WEBSITES/ })).toHaveAttribute('aria-checked', 'true');
  });

  test('every name fits above the dial and clear of the slab on laptop screens', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop and laptop sizes.');
    for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [1920, 1080], [860, 1000]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      for (const slug of ['rowszeins-delight', 'kinetix-athletics', 'page-fishing']) {
        await index(page).locator(`li[data-slug="${slug}"] a`).hover();
        const geometry = await page.evaluate(() => {
          const rect = (el: Element) => el.getBoundingClientRect();
          const names = [...document.querySelectorAll('#index li:not([hidden]) a')].map(rect);
          const label = [...document.querySelectorAll('#index li:has([aria-current="true"]) [data-meta], [data-slab] p')].find((el) => el.getClientRects().length && getComputedStyle(el).display !== 'none' && el.closest('[data-slab]') === null && getComputedStyle(el.parentElement!).display !== 'none');
          const meta = label ? rect(label) : { right: 0, bottom: 0, top: 0 };
          const webStop = rect(document.querySelector('#index [data-stop="web"]')!);
          const slab = rect(document.querySelector('[data-slab]')!);
          const dial = rect(document.querySelector('#index [data-dial-face]')!);
          const title = rect(document.querySelector('#index h1')!);
          return { names: names.map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })), meta: { r: meta.right, b: meta.bottom, t: meta.top }, slab: { l: slab.left, t: slab.top, b: slab.bottom }, dial: { t: dial.top, l: dial.left, r: Math.max(dial.right, webStop.right) }, title: { t: title.top, l: title.left }, vh: innerHeight };
        });
        const at = `${width}x${height}`;
        const last = geometry.names.at(-1)!;
        expect(last.b, `last name above the dial at ${at}`).toBeLessThanOrEqual(geometry.dial.t);
        expect(geometry.names[0].t, `first name below the pills at ${at}`).toBeGreaterThanOrEqual(64);
        for (const n of geometry.names) expect(n.r, `names clear of the slab at ${at}`).toBeLessThanOrEqual(geometry.slab.l);
        expect(geometry.meta.r, `meta clear of the slab at ${at} (${slug})`).toBeLessThanOrEqual(geometry.slab.l);
        expect(geometry.slab.b, `slab above the statement at ${at}`).toBeLessThanOrEqual(geometry.title.t);
        expect(geometry.title.l, `statement clear of the dial at ${at}`).toBeGreaterThanOrEqual(geometry.dial.r);
      }
    }
  });

  test('nothing is wider than the screen, from 320px up', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Widths are set directly on desktop.');
    for (const width of [320, 375, 390, 430, 768, 819, 820, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
      const widest = await page.locator('#index li a').evaluateAll((links) => Math.max(...links.map((a) => a.getBoundingClientRect().right)));
      expect(widest, `names inside the screen at ${width}px`).toBeLessThanOrEqual(width);
    }
  });

  test('on phones the slab sticks and the name in the middle of the screen is active', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Phones only.');
    await page.goto('/');
    await expect(page.locator('[data-stage-layer]')).toHaveCSS('position', 'sticky');
    const bandHeight = (await page.locator('[data-stage-layer]').boundingBox())!.height;
    const valence = index(page).locator('li[data-slug="valence-capital"]');
    await valence.evaluate((el) => {
      const r = el.getBoundingClientRect();
      scrollBy(0, r.top + r.height / 2 - innerHeight * 0.62);
    });
    await expect(index(page)).toHaveAttribute('data-active', 'valence-capital');
    // The band keeps its height from project to project, so the list never shifts under the reader.
    await page.waitForTimeout(600);
    await expect(index(page)).toHaveAttribute('data-active', 'valence-capital');
    expect((await page.locator('[data-stage-layer]').boundingBox())!.height).toBeCloseTo(bandHeight, 0);
    const slab = await page.locator('[data-slab]').boundingBox();
    expect(slab!.y).toBeGreaterThanOrEqual(0);
    expect(slab!.y).toBeLessThan(120);
  });

  test('the navigation takes the active line ink, below the index too', async ({ page }) => {
    await page.goto('/');
    const start = page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Start a project' });
    await expect(start).toHaveCSS('color', rgb(projects[0].index.ink));
    await page.locator('[data-line="service:wordpress"] [data-line-name]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
    });
    await expect(start).toHaveCSS('color', rgb(byslug('kinetix-athletics').index.ink));
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(start).toHaveCSS('color', rgb(projects[0].index.ink));
  });
});
