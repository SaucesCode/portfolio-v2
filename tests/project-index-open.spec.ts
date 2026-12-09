import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';

const index = (page: Page) => page.locator('#index');
const name = (page: Page, title: string) => index(page).getByRole('list', { name: 'Projects' }).getByRole('link', { name: title, exact: true });
const kinetix = projects.find((p) => p.slug === 'kinetix-athletics')!;
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

for (const motion of ['no-preference', 'reduce'] as const) {
  test.describe(`Opening a project (motion: ${motion})`, () => {
    test.use({ reducedMotion: motion });

    test('a project with a case study opens its case study', async ({ page }) => {
      await page.goto('/');
      await name(page, 'Rowszein’s Delight').click();
      await expect(page).toHaveURL(/\/work\/rowszeins-delight$/);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rowszein’s Delight');
    });

    test('a project without one opens in place, steps with Next, and closes back to its name', async ({ page, isMobile }) => {
      await page.goto('/');
      await name(page, 'Kinetix Athletics').click();
      await expect(page).toHaveURL(/\/$/);
      const details = page.getByRole('region', { name: 'Kinetix Athletics' });
      await expect(details).toBeVisible();
      await expect(details.getByRole('heading', { level: 2 })).toHaveText('Kinetix Athletics');
      await expect(details).toContainText(kinetix.provenance);
      await expect(details).toContainText(kinetix.note!);
      await expect(details.getByRole('link', { name: 'Visit the live site' })).toHaveAttribute('href', kinetix.links[0].href);
      const back = details.getByRole('button', { name: 'Return' });
      await expect(back).toBeFocused();
      await expect(index(page).locator('ul[aria-label="Projects"]')).toHaveAttribute('inert', '');

      await details.getByRole('button', { name: 'Next' }).click();
      const next = page.getByRole('region', { name: 'MeetingMode' });
      await expect(next).toBeVisible();
      await expect(index(page)).toHaveAttribute('data-active', 'meetingmode');
      await expect(page.locator('main')).toHaveCSS('background-color', rgb(projects.find((p) => p.slug === 'meetingmode')!.index.bg));

      await page.keyboard.press('Escape');
      await expect(next).toBeHidden();
      await expect(name(page, 'MeetingMode')).toBeFocused();
      await expect(index(page).locator('ul[aria-label="Projects"]')).not.toHaveAttribute('inert', '');
      if (!isMobile) {
        await page.getByRole('radio', { name: /WEBSITES/ }).click();
        await expect(index(page)).toHaveAttribute('data-filter', 'web');
      }
    });

    test('Return closes the panel and focus goes back to the name that opened it', async ({ page }) => {
      await page.goto('/');
      await name(page, 'Valence Capital').click();
      const details = page.getByRole('region', { name: 'Valence Capital' });
      await details.getByRole('button', { name: 'Return' }).click();
      await expect(details).toBeHidden();
      await expect(name(page, 'Valence Capital')).toBeFocused();
      const rowsShown = () => index(page).locator('li').evaluateAll((items) => items.every((li) => getComputedStyle(li).opacity === '1'));
      await expect.poll(rowsShown, { timeout: 2000 }).toBe(true);
    });

    test('Next stays within the dial’s choice', async ({ page, isMobile }) => {
      test.skip(isMobile, 'The dial is clicked on desktop.');
      await page.goto('/');
      await page.getByRole('radio', { name: /WEBSITES/ }).click();
      await expect(index(page)).toHaveAttribute('data-filter', 'web');
      await name(page, 'Nexus AI').click();
      await page.getByRole('region', { name: 'Nexus AI' }).getByRole('button', { name: 'Next' }).click();
      await expect(page.getByRole('region', { name: 'Kinetix Athletics' })).toBeVisible();
    });
  });
}

test('the slab takes the case study’s shared name only on the way to it, never while browsing', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover is checked on desktop.');
  await page.goto('/');
  // React tracks a shared name from when it is given; a name the slab dropped while turning would still
  // count as mounted, and clash with the case study's when that page opens.
  await name(page, 'QuickAid').hover();
  await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'quickaid');
  await expect(page.locator('[data-slab]')).not.toHaveAttribute('data-morph', /.+/);
  await page.evaluate(() => {
    const slab = document.querySelector('[data-slab]')!;
    new MutationObserver(() => {
      (window as unknown as { morphs: string[] }).morphs.push(slab.getAttribute('data-morph') ?? '');
    }).observe(slab, { attributeFilter: ['data-morph'] });
    (window as unknown as { morphs: string[] }).morphs = [];
  });
  await name(page, 'QuickAid').click();
  await expect(page).toHaveURL(/\/work\/quickaid$/);
  expect(await page.evaluate(() => (window as unknown as { morphs: string[] }).morphs)).toContain('work-quickaid');
});

test.describe('An opened project on a sharp screen', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });

  test('the grown slab loads an image with enough pixels for its size', async ({ page }) => {
    await page.goto('/');
    await name(page, 'Kinetix Athletics').click();
    await expect(page.getByRole('region', { name: 'Kinetix Athletics' })).toBeVisible();
    const image = page.locator('[data-slab] [data-face][data-visible] img');
    await expect
      .poll(() =>
        image.evaluate((img: HTMLImageElement) => {
          if (!img.currentSrc) return 0;
          const requested = Number(new URL(img.currentSrc).searchParams.get('w'));
          return requested / (img.getBoundingClientRect().width * devicePixelRatio);
        }),
      )
      .toBeGreaterThanOrEqual(0.95);
  });
});
