import { expect, test, type Page } from '@playwright/test';
import { site } from '../src/data/site';

const pills = (page: Page) => page.getByRole('navigation', { name: 'Site' });
const pages = ['/', '/work', '/work/rowszeins-delight', '/not-a-page'];

test.describe('Site pills', () => {
  for (const path of pages) {
    test(`the pills replace the header on ${path}`, async ({ page }) => {
      await page.goto(path);
      const nav = pills(page);
      const controls = [
        nav.getByRole('button', { name: site.name }),
        nav.getByRole('button', { name: 'Ask about my work' }),
        nav.getByRole('link', { name: 'Start a project' }),
      ];
      for (const control of controls) {
        await expect(control).toBeVisible();
        const box = (await control.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
      }
      await expect(page.getByRole('banner')).toHaveCount(0);
      await expect(nav.getByRole('link', { name: 'Start a project' })).toHaveAttribute('href', new RegExp(`^mailto:${site.email}`));
    });
  }

  test('the name opens a menu of the sections, and Escape returns focus', async ({ page }) => {
    await page.goto('/');
    const name = pills(page).getByRole('button', { name: site.name });
    await expect(name).toHaveAttribute('aria-expanded', 'false');
    await name.click();
    await expect(name).toHaveAttribute('aria-expanded', 'true');
    const menu = pills(page).getByRole('list', { name: 'Sections' });
    await expect(menu.getByRole('link')).toHaveText(['Work', 'Services', 'Process', 'About', 'Contact']);
    await expect(menu.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/work');
    for (const id of ['services', 'process', 'about', 'contact']) {
      await expect(menu.getByRole('link', { name: new RegExp(`^${id}$`, 'i') })).toHaveAttribute('href', `#${id}`);
    }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(name).toBeFocused();
  });

  test('away from the homepage the menu leads home, to the work page and back to the sections', async ({ page }) => {
    await page.goto('/work/rowszeins-delight');
    await pills(page).getByRole('button', { name: site.name }).click();
    const menu = pills(page).getByRole('list', { name: 'Sections' });
    await expect(menu.getByRole('link')).toHaveText(['Home', 'Work', 'Services', 'Process', 'About', 'Contact']);
    await expect(menu.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(menu.getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/#services');
    await expect(menu.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
    await menu.getByRole('link', { name: 'Services' }).click();
    await expect(page).toHaveURL(/\/#services$/);
    await expect(page.locator('#services')).toBeInViewport();
  });

  test('a click outside closes the menu', async ({ page }) => {
    await page.goto('/work');
    await pills(page).getByRole('button', { name: site.name }).click();
    await expect(pills(page).getByRole('list', { name: 'Sections' })).toBeVisible();
    await page.mouse.click(5, 400);
    await expect(pills(page).getByRole('list', { name: 'Sections' })).toBeHidden();
  });

  test('Start a project opens the form, and Ask opens the assistant', async ({ page }) => {
    await page.goto('/work');
    await pills(page).getByRole('link', { name: 'Start a project' }).click();
    await expect(page.getByRole('dialog', { name: 'Start a project' })).toBeVisible();
    await page.keyboard.press('Escape');
    await pills(page).getByRole('button', { name: 'Ask about my work' }).click();
    await expect(page.getByRole('dialog', { name: 'Ask about my work' })).toBeVisible();
  });

  test('the pills fit one row without overlap down to 320px', async ({ page }) => {
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/work');
      const boxes = await pills(page).locator(':scope > * > *').evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => ({ l: r.left, r: r.right, t: r.top })),
      );
      const tops = new Set(boxes.map((b) => Math.round(b.t)));
      expect(tops.size, `one row at ${width}px`).toBe(1);
      for (const b of boxes) expect(b.r, `inside the screen at ${width}px`).toBeLessThanOrEqual(width);
      const sorted = [...boxes].sort((a, b) => a.l - b.l);
      for (let i = 1; i < sorted.length; i++) expect(sorted[i].l, `no overlap at ${width}px`).toBeGreaterThanOrEqual(sorted[i - 1].r);
    }
  });
});
