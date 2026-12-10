import { expect, test, type Page } from '@playwright/test';
import { readSideOn, watchSideOn } from './fixtures/side-on';

const index = (page: Page) => page.locator('#index');
const slab = (page: Page) => page.locator('[data-slab]');
const shownImage = (page: Page) => slab(page).locator('[data-visible] img');
const row = (page: Page, slug: string) => index(page).locator(`li[data-slug="${slug}"] a`);

test.describe('Project index motion', () => {
  test.skip(({ isMobile }) => isMobile, 'Hover and pointer motion are checked on desktop.');

  test('rapid hovering always lands the slab on the last name', async ({ page }) => {
    await page.goto('/');
    for (const slug of ['rowszeins-delight', 'quickaid', 'meetingmode', 'valence-capital', 'nexus-ai']) {
      await row(page, slug).hover();
      await page.waitForTimeout(80);
    }
    await expect(slab(page)).toHaveAttribute('data-shown', 'nexus-ai', { timeout: 3000 });
    await expect(shownImage(page)).toHaveAttribute('src', /nexus-ai/);
    await page.waitForTimeout(800);
    await expect(slab(page)).toHaveAttribute('data-shown', 'nexus-ai');
  });

  test('the slab glides to a new project, without turning over', async ({ page }) => {
    await page.goto('/');
    await watchSideOn(page);
    await row(page, 'quickaid').hover();
    await expect(slab(page)).toHaveAttribute('data-shown', 'quickaid');
    await page.waitForTimeout(700);
    expect(await readSideOn(page)).toBeLessThan(0.05);
  });

  test('a slab with a second screen turns over to show it, and back', async ({ page }) => {
    await page.goto('/');
    await row(page, 'rowszeins-delight').hover();
    const turn = page.getByRole('button', { name: 'Turn over: another screen from Rowszein’s Delight' });
    await page.waitForTimeout(700);
    // Asked for in so many words, so this one does turn the slab over.
    await watchSideOn(page);
    await turn.click();
    await expect(shownImage(page)).toHaveAttribute('src', /record-sale/);
    await page.waitForTimeout(700);
    expect(await readSideOn(page)).toBeGreaterThan(0.9);
    await turn.click();
    await expect(shownImage(page)).toHaveAttribute('src', /recipes/);
    await row(page, 'thread-and-form').hover();
    await expect(page.getByRole('button', { name: /^Turn over/ })).toHaveCount(0);
  });

  test('the needle springs to the chosen stop', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: /WEBSITES/ }).click();
    await expect.poll(() => index(page).locator('[data-needle]').evaluate((el) => (el as SVGGElement).style.transform), { timeout: 3000 }).toBe('rotate(60deg)');
  });

  test('filtering back and forth leaves every row settled', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: /WEBSITES/ }).click();
    await page.getByRole('radio', { name: /SYSTEMS/ }).click();
    await page.getByRole('radio', { name: /ALL/ }).click();
    await expect(index(page)).toHaveAttribute('data-filter', 'all');
    const settled = () =>
      index(page)
        .locator('li')
        .evaluateAll((items) => items.every((li) => !(li as HTMLElement).hidden && !li.getAttribute('style') && getComputedStyle(li).transform === 'none'));
    await expect.poll(settled, { timeout: 4000 }).toBe(true);
    // The queue is free again: the next turn of the dial still filters.
    await page.getByRole('radio', { name: /WEBSITES/ }).click();
    await expect(index(page)).toHaveAttribute('data-filter', 'web');
  });

  test('names are fully shown soon after load', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);
    const opacities = await index(page).locator('li a').evaluateAll((links) => links.map((a) => getComputedStyle(a).opacity));
    expect(new Set(opacities)).toEqual(new Set(['1']));
  });

  test('loading and hovering shift nothing', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    for (const slug of ['quickaid', 'kinetix-athletics', 'meetingmode', 'nexus-ai', 'page-fishing']) {
      await row(page, slug).hover();
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
  });
});

test.describe('Project index with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test.skip(({ isMobile }) => isMobile, 'Hover is checked on desktop.');

  test('changes are immediate and nothing turns', async ({ page }) => {
    await page.goto('/');
    await row(page, 'quickaid').hover();
    await expect(slab(page)).toHaveAttribute('data-shown', 'quickaid', { timeout: 100 });
    await expect(shownImage(page)).toHaveAttribute('src', /quickaid/);
    const transform = await slab(page).locator('[data-spin]').evaluate((el) => el.style.transform);
    expect(transform).not.toContain('rotateY(180');
    await page.getByRole('radio', { name: /WEBSITES/ }).click();
    await expect(index(page)).toHaveAttribute('data-filter', 'web', { timeout: 100 });
    expect(await index(page).locator('[data-needle]').evaluate((el) => (el as SVGGElement).style.transform)).toBe('rotate(60deg)');
  });
});
