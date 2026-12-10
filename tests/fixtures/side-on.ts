import type { Page } from '@playwright/test';

/**
 * Watches the slab's spin on every frame for a while and keeps the furthest it came to side-on
 * (0 square to the screen, 1 edge-on). A half turn passes through 1; a glide stays near 0.
 * Start it, cause the change, then read it with `readSideOn` once the change has had time.
 */
export const watchSideOn = (page: Page, forMs = 2500) =>
  page.evaluate((ms) => {
    const spin = document.querySelector<HTMLElement>('[data-slab] [data-spin]')!;
    const w = window as unknown as { sideOn: number };
    w.sideOn = 0;
    const until = performance.now() + ms;
    const look = () => {
      w.sideOn = Math.max(w.sideOn, Math.abs(new DOMMatrix(getComputedStyle(spin).transform).m13));
      if (performance.now() < until) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, forMs);

export const readSideOn = (page: Page) => page.evaluate(() => (window as unknown as { sideOn: number }).sideOn);
