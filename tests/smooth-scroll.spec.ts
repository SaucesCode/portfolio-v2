import { expect, test, type Page } from '@playwright/test';

const lenisOn = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('lenis'));

test.describe('Scrolling with a mouse wheel', () => {
  test.skip(({ isMobile }) => isMobile, 'A mouse wheel is a computer thing; touch keeps the browser’s own scrolling.');

  test('glides to where the wheel sends it, rather than jumping', async ({ page }) => {
    await page.goto('/#about');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => lenisOn(page)).toBe(true);
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 600);
    const early = await page.evaluate(() => scrollY);
    expect(early).toBeLessThan(600);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(590);
  });

  test('a click stops the glide where it is, so the site’s own jumps are not pulled back', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => lenisOn(page)).toBe(true);
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 2400);
    await page.waitForTimeout(80);
    await page.mouse.down();
    await page.mouse.up();
    const stopped = await page.evaluate(() => scrollY);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBeCloseTo(stopped, -1);
    expect(stopped).toBeLessThan(2390);
  });

  test('a visitor who asks for reduced motion keeps the browser’s own scrolling', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(await lenisOn(page)).toBe(false);
  });
});

test('on a phone the page keeps the browser’s own scrolling', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Phones only.');
  await page.goto('/');
  await page.waitForTimeout(300);
  expect(await lenisOn(page)).toBe(false);
});
