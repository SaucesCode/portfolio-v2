import { expect, test, type Page } from '@playwright/test';
import { projects } from '../src/data/projects';
import { services } from '../src/data/services';
import { phases } from '../src/data/terms';
import { site } from '../src/data/site';
import { needs } from '../src/lib/inquiry/rules';
import { closingPalette, processPalettes } from '../src/lib/scroll-index/lines';
import { readSideOn, watchSideOn } from './fixtures/side-on';

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
const paletteOf = (slug: string) => projects.find((p) => p.slug === slug)!.index;
const line = (page: Page, key: string) => page.locator(`[data-line="${key}"]`);

/** Scrolls so the line's name sits on the band (the middle of the screen; under the card on phones). */
async function toBand(page: Page, key: string, offset = 0) {
  await line(page, key).evaluate((el, by) => {
    const phone = matchMedia('(max-width: 819.98px)').matches;
    const band = innerHeight * (phone ? 0.62 : 0.5);
    const name = el.querySelector('[data-line-name]')!.getBoundingClientRect();
    window.scrollBy({ top: name.top + name.height / 2 - band + by, behavior: 'instant' });
  }, offset);
}

async function atBand(page: Page, key: string) {
  await toBand(page, key);
  await expect(line(page, key)).toHaveAttribute('data-active', '');
}

/** Waits until the slab has finished crossing to its side of the page. */
async function slabSettled(page: Page) {
  await page.waitForFunction(() => {
    const rig = document.querySelector('[data-slab-rig]');
    return !rig || rig.getAnimations().length === 0;
  });
}

const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test.describe('One index, top to bottom', () => {
  test('each service line, at the band, sets the page colours and the slab', async ({ page }) => {
    await page.goto('/');
    for (const service of services) {
      await atBand(page, `service:${service.id}`);
      await expect(page.locator('main')).toHaveCSS('background-color', rgb(paletteOf(service.lead).bg));
      await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', service.lead);
    }
  });

  test('scrolling back into the index restores its active project', async ({ page, isMobile }) => {
    await page.goto('/');
    const name = page.locator('#index').getByRole('link', { name: 'Thread & Form', exact: true });
    if (isMobile) {
      await name.evaluate((el) => {
        const box = el.getBoundingClientRect();
        window.scrollBy({ top: box.top + box.height / 2 - innerHeight * 0.62, behavior: 'instant' });
      });
    } else {
      await name.hover();
    }
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'thread-and-form');
    await atBand(page, 'service:wordpress');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'kinetix-athletics');
    if (isMobile) {
      await name.evaluate((el) => {
        const box = el.getBoundingClientRect();
        window.scrollBy({ top: box.top + box.height / 2 - innerHeight * 0.62, behavior: 'instant' });
      });
    } else {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    }
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'thread-and-form');
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(paletteOf('thread-and-form').bg));
  });

  test('the slab changes sides with the sections, and the reading column takes the other', async ({ page, isMobile }) => {
    test.skip(isMobile, 'On phones the slab is a card across the top.');
    await page.goto('/');
    const layer = page.locator('[data-stage-layer]');
    for (const [key, side] of [['service:backend', 'left'], ['step:2', 'right'], ['about', 'left'], ['contact', 'left'], ['service:applications', 'left']] as const) {
      await atBand(page, key);
      await expect(layer, key).toHaveAttribute('data-side', side);
      await slabSettled(page);
      const { slab, name, width } = await page.evaluate((k) => {
        const rect = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
        return { slab: rect(document.querySelector('[data-stage-layer] [data-slab]')!), name: rect(document.querySelector(`[data-line="${k}"] [data-line-name]`)!), width: innerWidth };
      }, key);
      if (side === 'left') {
        expect(slab.right, key).toBeLessThanOrEqual(width / 2);
        expect(name.left, key).toBeGreaterThanOrEqual(slab.right);
      } else {
        expect(slab.left, key).toBeGreaterThanOrEqual(width / 2);
        expect(name.right, key).toBeLessThanOrEqual(slab.left);
      }
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(layer).toHaveAttribute('data-side', 'right');
  });

  test('a gap after the last service keeps it as the line', async ({ page }) => {
    await page.goto('/');
    const last = services.at(-1)!;
    await atBand(page, `service:${last.id}`);
    const below = await line(page, `service:${last.id}`).evaluate((el) => el.getBoundingClientRect().height);
    await toBand(page, `service:${last.id}`, below);
    await page.waitForTimeout(300);
    await expect(line(page, `service:${last.id}`)).toHaveAttribute('data-active', '');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', last.lead);
  });

  test('the slab stays on screen beside the services and never covers the active line', async ({ page, isMobile }) => {
    await page.goto('/');
    for (const service of services) {
      const key = `service:${service.id}`;
      await atBand(page, key);
      await slabSettled(page);
      const boxes = await page.evaluate(
        ([active, phone]) => {
          const rect = (el: Element) => el.getBoundingClientRect().toJSON() as DOMRect;
          const stage = rect(document.querySelector('[data-slab] [data-stage]')!);
          const names = phone
            ? [rect(document.querySelector(`[data-line="${active}"]`)!)]
            : [...document.querySelectorAll('[data-line-name]')].map(rect).filter((r) => r.bottom > 0 && r.top < innerHeight);
          return { stage, names, width: innerWidth, height: innerHeight };
        },
        [key, isMobile] as const,
      );
      expect(boxes.stage.top, key).toBeGreaterThanOrEqual(0);
      expect(boxes.stage.bottom, key).toBeLessThanOrEqual(boxes.height);
      // Beside the services the slab stands on the left, and the lines read on the right.
      if (!isMobile) expect(boxes.stage.right, key).toBeLessThanOrEqual(boxes.width * 0.45);
      for (const name of boxes.names) expect(overlaps(boxes.stage, name), key).toBe(false);
    }
  });

  test('resizing across 820px keeps the active line and clears it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'resizes a desktop window');
    await page.goto('/');
    await atBand(page, 'service:backend');
    for (const size of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(size);
      await expect(line(page, 'service:backend')).toHaveAttribute('data-active', '');
      await expect
        .poll(() =>
          page.evaluate(() => {
            const a = document.querySelector('[data-slab] [data-stage]')!.getBoundingClientRect();
            const b = document.querySelector('[data-line="service:backend"]')!.getBoundingClientRect();
            return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          }),
        )
        .toBe(false);
    }
  });

  test('a project open in place closes when the index leaves the band', async ({ page }) => {
    await page.goto('/');
    await page.locator('#index').getByRole('link', { name: 'Kinetix Athletics', exact: true }).click();
    await expect(page.locator('[data-panel]')).toBeVisible();
    await atBand(page, 'service:applications');
    await expect(page.locator('[data-panel]')).toHaveCount(0);
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'rowszeins-delight');
  });

  test('back from a case study restores the index', async ({ page }) => {
    await page.goto('/');
    await page.locator('#index').getByRole('link', { name: 'Rowszein’s Delight', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/rowszeins-delight$/);
    await page.goBack();
    await expect(page.locator('#index')).toBeInViewport();
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'rowszeins-delight');
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(paletteOf('rowszeins-delight').bg));
  });

  test('reduced motion swaps the page colours at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const durations = await page.locator('main').evaluate((el) => getComputedStyle(el).transitionDuration.split(',').map((d) => d.trim()));
    // The site-wide reduced-motion rule caps every transition at 1ms.
    for (const d of durations) expect(parseFloat(d)).toBeLessThanOrEqual(0.001);
  });
});

/** The side the slab says it shows is the side turned toward the viewer. */
async function facesItsShownSide(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const spin = document.querySelector('[data-spin]')!;
        const side = (document.querySelector('[data-slab] [data-face][data-visible]') as HTMLElement).dataset.face;
        const cos = new DOMMatrix(getComputedStyle(spin).transform === 'none' ? undefined : getComputedStyle(spin).transform).m11;
        return (cos > 0 ? 'front' : 'back') === side;
      }),
    )
    .toBe(true);
}

test('turning from a case study to a face without one shows the new face', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(800);
  await atBand(page, 'step:0');
  await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'step:0');
  await facesItsShownSide(page);
  await atBand(page, 'service:applications');
  await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'rowszeins-delight');
  await facesItsShownSide(page);
});

test.describe('The process', () => {
  test('each process step sets its stop and a typographic face', async ({ page }) => {
    await page.goto('/');
    for (const [n, phase] of phases.entries()) {
      await atBand(page, `step:${n}`);
      await expect(page.locator('main')).toHaveCSS('background-color', rgb(processPalettes[n].bg));
      await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', `step:${n}`);
      const face = page.locator('[data-slab] [data-face][data-visible]');
      await expect(face).toContainText(String(n + 1).padStart(2, '0'));
      await expect(face).toContainText(phase.title);
      if (phase.pay) await expect(face).toContainText(phase.pay);
    }
  });

  test('the FAQ is always readable and never a line', async ({ page }) => {
    await page.goto('/');
    const faq = page.locator('#process [data-faq]');
    await expect(faq.getByRole('heading', { level: 3 })).toHaveCount(3);
    await expect(faq.locator('[data-line]')).toHaveCount(0);
    for (const answer of await faq.locator('[data-answer]').all()) await expect(answer).toHaveCSS('opacity', '1');
  });

  test('arriving at /#process sets the line at the band, not the index’s', async ({ page }) => {
    await page.goto('/#process');
    await expect(page.locator('main')).toHaveAttribute('data-active-section', 'process');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', /^step:/);
  });

  test('/#featured still lands on the index', async ({ page }) => {
    await page.goto('/#featured');
    await expect(page).toHaveURL(/#index$/);
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(projects[0].index.bg));
  });
});

test('About shows the GitHub graph in the closing palette', async ({ page }) => {
  await page.goto('/');
  await atBand(page, 'about');
  await expect(page.locator('main')).toHaveCSS('background-color', rgb(closingPalette.bg));
  await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'about');
  const face = page.locator('[data-slab] [data-face][data-visible]');
  expect(await face.locator('rect').count()).toBeGreaterThan(300);
  await expect(face.locator('[data-github-total]')).toHaveText(/^\d[\d,]* contributions in the last year$/);
  await expect(face.getByRole('link', { name: 'github.com/SaucesCode' })).toHaveAttribute('href', 'https://github.com/SaucesCode');
});

test.describe('Contact: the first question', () => {
  const face = (page: Page) => page.locator('[data-slab] [data-face][data-visible]');
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'Start a project' });
  const radio = (page: Page, id: string) => page.locator(`input[name="need"][value="${id}"]`);

  test('the contact line turns the slab to the first question', async ({ page, isMobile }) => {
    test.skip(isMobile, 'On phones the card steps aside at Contact.');
    await page.goto('/');
    await atBand(page, 'contact');
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(closingPalette.bg));
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
    await expect(face(page)).toContainText('What do you need?');
    for (const need of needs) await expect(face(page).locator('button', { hasText: need.label })).toBeVisible();
  });

  test('choosing a need on the slab opens the form with it chosen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'On phones the choices are inline.');
    await page.goto('/');
    await atBand(page, 'contact');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
    await face(page).locator('button', { hasText: 'A WordPress site' }).click();
    await expect(dialog(page)).toBeVisible();
    await expect(radio(page, 'wordpress')).toBeChecked();
    await expect(page.locator('#inquiry-message')).toBeFocused();
  });

  test('an earlier choice in the draft is not overwritten', async ({ page, isMobile }) => {
    test.skip(isMobile, 'On phones the choices are inline.');
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Start a project', exact: true }).click();
    await dialog(page).getByRole('radio', { name: 'A website or landing page' }).check();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await atBand(page, 'contact');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
    await face(page).locator('button', { hasText: 'A WordPress site' }).click();
    await expect(dialog(page)).toBeVisible();
    await expect(radio(page, 'website')).toBeChecked();
  });

  test('the choices sit in the keyboard order with the contact copy, and the slab shows the focused one', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The slab mirrors focus on desktop.');
    await page.goto('/');
    await page.locator('#contact').getByRole('link', { name: site.email }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('group', { name: 'What do you need?' }).getByRole('button', { name: needs.at(-1)!.label })).toBeFocused();
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
    await expect(face(page).locator('button[data-focused]')).toHaveText(needs.at(-1)!.label);
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await expect(radio(page, needs.at(-1)!.id)).toBeChecked();
  });

  test('on phones the card stays at Contact, asking the question, and the choices are inline under it', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Phones only.');
    await page.goto('/');
    await atBand(page, 'contact');
    await expect(page.locator('[data-stage-layer]')).toHaveCSS('opacity', '1');
    await expect(face(page)).toContainText('What do you need?');
    // The card asks; the choices themselves are the full-size buttons in the page, not drawn twice.
    await expect(face(page).getByText(needs[0].label)).toBeHidden();
    const group = page.getByRole('group', { name: 'What do you need?' });
    await expect(group).toBeVisible();
    await group.getByRole('button', { name: 'A WordPress site' }).tap();
    await expect(dialog(page)).toBeVisible();
    await expect(radio(page, 'wordpress')).toBeChecked();
  });

  test('flinging to the end lands on Contact', async ({ page }) => {
    await page.goto('/');
    await atBand(page, 'service:applications');
    await page.keyboard.press('End');
    await page.waitForTimeout(1500);
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
    await expect(page.locator('main')).toHaveCSS('background-color', rgb(closingPalette.bg));
  });
});

test.describe('The compass', () => {
  const compass = (page: Page) => page.getByRole('navigation', { name: 'Sections' });

  test('the compass appears only after the dial leaves', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The compass is a desktop instrument.');
    await page.goto('/');
    await expect(compass(page)).toBeHidden();
    await atBand(page, 'service:applications');
    await expect(compass(page)).toBeVisible();
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(compass(page)).toBeHidden();
  });

  test('the compass marks the current section and its links scroll there', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The compass is a desktop instrument.');
    await page.goto('/');
    await atBand(page, 'step:2');
    await expect(compass(page).getByRole('link', { name: 'Process' })).toHaveAttribute('aria-current', 'location');
    await expect(compass(page).locator('[aria-current]')).toHaveCount(1);
    await expect(compass(page)).toHaveCSS('transform', 'none');
    for (const [name, href] of [['Work', '#index'], ['Services', '#services'], ['Process', '#process'], ['About', '#about'], ['Contact', '#contact']]) {
      const link = compass(page).getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', href);
      const box = (await link.boundingBox())!;
      expect(Math.min(box.width, box.height), `${name} is a 44px target`).toBeGreaterThanOrEqual(44);
    }
    await compass(page).getByRole('link', { name: 'About' }).click();
    await expect(page.locator('#about')).toBeInViewport();
  });

  test('at Contact the slab holds still, but keeps a slight turn so it reads as the same slab', async ({ page }) => {
    await page.goto('/');
    await atBand(page, 'contact');
    const tilt = page.locator('[data-tilt]');
    await expect.poll(() => tilt.evaluate((el) => (el as HTMLElement).style.transform)).toBe('');
    const pose = () => tilt.evaluate((el) => getComputedStyle(el).transform);
    await expect.poll(() => tilt.evaluate((el) => el.getAnimations().length)).toBe(0);
    await expect.poll(pose).toMatch(/^matrix3d\(/);
    const sinTurn = await tilt.evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m13));
    expect(sinTurn).toBeGreaterThan(Math.sin((2 * Math.PI) / 180));
    expect(sinTurn).toBeLessThan(Math.sin((10 * Math.PI) / 180));
  });

  test('a jump that leaves the band between lines still hands the slab to the nearest one', async ({ page }) => {
    await page.goto('/');
    // As a menu jump can land: the band in the gap between the Services heading and its first line,
    // with the index's project still on the slab from before the jump.
    await page.locator('#services').evaluate((section) => {
      const band = innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5);
      const lead = section.querySelector('[data-line-lead]')!.getBoundingClientRect();
      const first = section.querySelector('[data-line]')!.getBoundingClientRect();
      scrollBy({ top: (lead.bottom + first.top) / 2 - band, behavior: 'instant' });
    });
    const first = services[0];
    await expect(line(page, `service:${first.id}`)).toHaveAttribute('data-active', '');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', first.lead);
  });

  test('Contact in the menu lands on Contact, and the slab shows it', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'James Patrick De Mesa' }).click();
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Contact' }).click();
    await expect(page.getByRole('heading', { name: 'Have something to build?' })).toBeInViewport();
    await expect(line(page, 'contact')).toHaveAttribute('data-active', '');
    await expect(page.locator('[data-slab]')).toHaveAttribute('data-shown', 'contact');
  });

  test('the compass keeps clear of the reading column, the slab and its turn-over', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The compass is a desktop instrument.');
    for (const [width, height] of [[1280, 800], [1440, 900], [1366, 625], [900, 600], [1440, 600]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await atBand(page, 'service:backend');
      await expect(compass(page)).toHaveCSS('transform', 'none');
      const box = await compass(page).evaluate((el) => el.getBoundingClientRect().toJSON());
      await slabSettled(page);
      const text = await page.evaluate(() => {
        const rects: DOMRect[] = [];
        for (const el of document.querySelectorAll('main [data-line], main [data-line-lead]')) {
          const range = document.createRange();
          range.selectNodeContents(el);
          for (const r of range.getClientRects()) if (r.bottom > 0 && r.top < innerHeight && r.width > 0) rects.push(r.toJSON());
        }
        return rects;
      });
      for (const r of text) expect(overlaps(box, r), `clear of the text at ${width}x${height}`).toBe(false);
      for (const sel of ['[data-slab]', '[data-slab-foot]']) {
        const other = await page.locator(`[data-stage-layer] ${sel}`).first().evaluate((el) => el.getBoundingClientRect().toJSON());
        expect(overlaps(box, other), `clear of ${sel} at ${width}x${height}`).toBe(false);
      }
    }
  });

  test('no compass on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await atBand(page, 'service:applications');
    await expect(compass(page)).toBeHidden();
  });

  test("the dial's ticks are unchanged", async ({ page }) => {
    await page.goto('/');
    const ticks = page.locator('[data-dial] [data-dial-face] svg > line');
    await expect(ticks).toHaveCount(33);
    const at = (i: number) => ticks.nth(i).evaluate((el) => ['x1', 'y1', 'x2', 'y2'].map((a) => Number(el.getAttribute(a))));
    expect(await at(0)).toEqual([59.7, 120.55, 43.94, 117.77]);
    expect(await at(32)).toEqual([280.3, 120.55, 296.06, 117.77]);
  });
});

// Lines pass quickly, and turning the slab over and swinging it for every one was too much: the
// face glides instead, at one fixed angle, on every screen.
test.describe('The slab, calm', () => {
  const tilt = (page: Page) => page.locator('[data-stage-layer] [data-tilt]');
  const turnOf = (page: Page) => tilt(page).evaluate((el) => Math.round(Math.asin(new DOMMatrix(getComputedStyle(el).transform).m13) * (180 / Math.PI)));

  test('holds a steady angle, without floating, set back on the edge nearest the text', async ({ page, isMobile }) => {
    await page.goto('/');
    await expect.poll(() => tilt(page).evaluate((el) => (el as HTMLElement).style.transform)).toBe('');
    const first = await turnOf(page);
    expect(Math.abs(first)).toBeGreaterThanOrEqual(3);
    expect(Math.abs(first)).toBeLessThanOrEqual(8);
    await atBand(page, `service:${services[0].id}`);
    await expect(page.locator('[data-stage-layer]')).toHaveAttribute('data-side', 'left');
    await page.waitForTimeout(600);
    expect(await tilt(page).evaluate((el) => (el as HTMLElement).style.transform)).toBe('');
    // From tablet width the slab has crossed to the left, so it now faces right; a phone's card stays put.
    expect(await turnOf(page)).toBe(isMobile ? first : -first);
  });

  // A picture drawn on a layer of its own ignores its face's hidden back unless it hides its own:
  // the new picture on the turned-away face then flashed through, mirrored, just before a change.
  test('a turned-away picture never shows through, mirrored', async ({ page }) => {
    await page.goto('/');
    const sides = await page.locator('[data-slab] [data-face] *').evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).backfaceVisibility))]);
    expect(sides).toEqual(['hidden']);
    // Fading the spin itself would flatten it and show its back the same way; the glide fades the stage.
    await page.evaluate(() => {
      const spin = document.querySelector<HTMLElement>('[data-slab] [data-spin]')!;
      const w = window as unknown as { faded: boolean };
      w.faded = false;
      const until = performance.now() + 2500;
      const look = () => {
        if (getComputedStyle(spin).opacity !== '1') w.faded = true;
        if (performance.now() < until) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await atBand(page, 'service:backend');
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => (window as unknown as { faded: boolean }).faded)).toBe(false);
  });

  test('a new line glides its face in rather than turning the card over', async ({ page }) => {
    await page.goto('/');
    await atBand(page, 'service:wordpress');
    await page.waitForTimeout(700);
    await watchSideOn(page);
    await atBand(page, 'service:backend');
    await page.waitForTimeout(700);
    expect(await readSideOn(page)).toBeLessThan(0.05);
  });
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every service is filled and its details are at full strength', async ({ page }) => {
    await page.goto('/');
    for (const service of services) {
      const el = line(page, `service:${service.id}`);
      await expect(el.locator('[data-line-name]')).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
      await expect(el.locator('[data-line-details]')).toHaveCSS('opacity', '1');
      await expect(el).toContainText(service.description);
    }
  });
});
