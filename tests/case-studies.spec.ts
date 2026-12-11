import { expect, test, type Locator, type Page } from '@playwright/test';
import { caseStudies, featuredSoftware, featuredWebsite, getCaseStudy, projects } from '../src/data/projects';
import { traceSteps } from '../src/data/rowszein-trace';
import { site } from '../src/data/site';
import { terms } from '../src/data/terms';

const cases = [
  { slug: 'rowszeins-delight', type: 'SoftwareApplication' },
  { slug: 'thread-and-form', type: 'CreativeWork' },
  { slug: 'quickaid', type: 'SoftwareApplication' },
  { slug: 'this-site', type: 'WebSite' },
  { slug: 'sentinel-fs', type: 'SoftwareApplication' },
  { slug: 'siameal-snap', type: 'SoftwareApplication' },
].map((entry) => ({ ...entry, project: getCaseStudy(entry.slug) }));

/** Below this width the chapters stack under the slab instead of sliding beside it. */
const phoneWidth = 820;
const isStacked = (page: Page) => page.viewportSize()!.width < phoneWidth;

/** The open case study: a region named by its title, beside the slab. */
const study = (page: Page, title: string) => page.getByRole('region', { name: title, exact: true });
const chapters = (page: Page) => page.locator('[data-chapter]');
const counter = (page: Page) => page.locator('[data-counter]');
const pad = (n: number) => String(n).padStart(2, '0');

/** Scrolls the page so chapter `i` of `count` rests beside the slab. */
const restOnChapter = async (page: Page, i: number) => {
  await page.evaluate((i) => {
    const index = document.getElementById('index')!;
    const count = index.querySelectorAll('[data-chapter]').length;
    const top = index.getBoundingClientRect().top + scrollY;
    const span = index.offsetHeight - innerHeight;
    scrollTo({ top: top + (count > 1 ? (span * i) / (count - 1) : 0), behavior: 'instant' });
  }, i);
};

/** Opens one of a case study's interactive pieces from its Try it chapter, the way a reader does. */
const openTryIt = async (page: Page, slug: string, label: string | RegExp): Promise<Locator> => {
  await page.goto(`/work/${slug}`);
  const button = page.locator('[data-chapter="try-it"]').getByRole('button', { name: label });
  if (!isStacked(page)) {
    await restOnChapter(page, (await chapters(page).count()) - 1);
    await expect(button).toBeInViewport();
  }
  await button.click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  return dialog;
};

const jsonLdGraphs = (page: Page) =>
  page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? '{}')['@graph'] ?? []).flat());

test.describe('Case studies: their own addresses', () => {
  for (const { slug, project, type } of cases) {
    test(`${project.title} loads directly, open in the index, with its own metadata`, async ({ page, request }) => {
      const response = await page.goto(project.caseStudy);
      expect(response?.status()).toBe(200);
      await expect(study(page, project.title).getByRole('heading', { level: 2, name: project.title })).toBeVisible();
      await expect(page.locator('#index ul[aria-label="Projects"]')).toHaveAttribute('inert', '');

      await expect(page).toHaveTitle(new RegExp(`^${project.title}: .+ \\| ${site.name}$`));
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{80,}/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${project.caseStudy}$`));
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', new RegExp(`${project.caseStudy}$`));
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');

      for (const property of ['og:image', 'twitter:image']) {
        const attribute = property.startsWith('og') ? 'property' : 'name';
        const url = await page.locator(`meta[${attribute}="${property}"]`).first().getAttribute('content');
        expect(url, property).toContain(`/work/${slug}/`);
        const image = await request.get(new URL(url!).pathname + new URL(url!).search);
        expect(image.ok()).toBe(true);
        expect(image.headers()['content-type']).toBe('image/png');
      }
      await expect(page.locator('meta[property="og:image:alt"]').first()).toHaveAttribute('content', /.{20,}/);

      const graph = await jsonLdGraphs(page);
      const types = graph.map((node: { '@type'?: string }) => node['@type']);
      for (const expected of ['Article', type, 'SoftwareSourceCode', 'BreadcrumbList', 'Person']) expect(types).toContain(expected);
      const work = graph.find((node: { '@type'?: string }) => node['@type'] === type);
      expect(work.name).toBe(project.title);
      const crumbs = graph.find((node: { '@type'?: string }) => node['@type'] === 'BreadcrumbList');
      expect(crumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(['Work', project.title]);
      expect(crumbs.itemListElement[0].item).toMatch(/\/#index$/);
      expect(crumbs.itemListElement[1].item).toMatch(new RegExp(`${project.caseStudy}$`));
      const article = graph.find((node: { '@type'?: string }) => node['@type'] === 'Article');
      expect(article.datePublished).toBe(project.caseStudyDates.published);
      expect(article.dateModified).toBe(project.caseStudyDates.updated);
    });

    test(`${project.title} reads at a glance first: figures, facts and its links`, async ({ page }) => {
      await page.goto(project.caseStudy);
      const glance = chapters(page).first();
      await expect(glance).toBeInViewport();
      for (const link of project.links) await expect(glance.locator(`a[href="${link.href}"]`)).toBeVisible();
      await expect(page.locator('[data-chapter="figures"] dl[aria-label="At a glance"] dt')).toHaveCount(3);
      // Ordered headings: the page's h1, the study's h2, each chapter's h3.
      const levels = await page.locator('main h1, main h2, main h3').evaluateAll((hs) => hs.filter((h) => !h.closest('dialog')).map((h) => Number(h.tagName[1])));
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
      expect(await page.locator('img').evaluateAll((imgs) => imgs.every((img) => img.getAttribute('alt') !== null))).toBe(true);
    });
  }

  test('the sitemap lists the homepage and exactly the case studies that exist', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
    expect(paths.sort()).toEqual(['/', ...caseStudies.map((p) => p.caseStudy)].sort());
    for (const path of paths) expect((await request.get(path)).status()).toBe(200);
    for (const project of caseStudies) {
      expect(xml).toContain(`${project.caseStudy}</loc>
<lastmod>${project.caseStudyDates.updated}`);
    }
    const newest = caseStudies.map((p) => p.caseStudyDates.updated).sort().at(-1);
    expect(xml).toMatch(new RegExp(`/</loc>\\s*<lastmod>${newest}`));
  });

  test('llms.txt maps the site in plain text for language models', async ({ request }) => {
    const response = await request.get('/llms.txt');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/plain');
    const text = await response.text();
    expect(text.startsWith(`# ${site.name}

> `)).toBe(true);
    for (const project of caseStudies) expect(text).toContain(`[${project.title}](${site.url}${project.caseStudy})`);
    expect(text).toContain(site.email);
    expect(text).toContain('## Working with me');
    for (const term of terms) expect(text).toContain(term.body);
    expect(text).toContain(site.availability);
    expect(text).not.toMatch(/US\$|USD/);
  });

  test('a case study that does not exist returns 404', async ({ request }) => {
    expect((await request.get('/work/not-a-project')).status()).toBe(404);
  });

  test('a missing page explains itself and leads back to the work', async ({ page }) => {
    const response = await page.goto('/work/not-a-project');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'This page doesn’t exist' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: 'Back to the homepage' })).toHaveAttribute('href', '/');
    for (const project of caseStudies) {
      await expect(page.getByRole('main').getByRole('link', { name: new RegExp(project.title) })).toHaveAttribute('href', project.caseStudy);
    }
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: site.name })).toBeVisible();
    const radius = await page.getByRole('main').getByRole('link', { name: 'Back to the homepage' }).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
    expect(radius).toBeGreaterThan(20);
  });

  test('no placeholder press quotes or client claims appear, notes included', async ({ page }) => {
    for (const { project } of cases) {
      await page.goto(project.caseStudy);
      const text = ((await study(page, project.title).textContent()) ?? '').toLowerCase();
      for (const phrase of ['vogue', 'harper', 'awwwards', 'testimonial', 'our client', 'commissioned by']) expect(text, `${project.title}: ${phrase}`).not.toContain(phrase);
    }
  });
});

test.describe('Case studies: opened in place', () => {
  test('crossing the phone width keeps the study open on the chapter being read', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Starts at a laptop size.');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(featuredSoftware.caseStudy!);
    // A late chapter: the stacked layout is far shorter, so the old scroll position would land past it.
    const total = await chapters(page).count();
    await restOnChapter(page, total - 2);
    await expect(counter(page)).toHaveText(`${pad(total - 1)} / ${pad(total)}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(study(page, featuredSoftware.title)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${featuredSoftware.caseStudy}$`));
    await expect(chapters(page).nth(total - 2)).toBeInViewport();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(study(page, featuredSoftware.title)).toBeVisible();
    await expect(counter(page)).toHaveText(`${pad(total - 1)} / ${pad(total)}`);
  });

  test('an open Try it piece stays open across the phone width', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Starts at a laptop size.');
    await page.setViewportSize({ width: 1280, height: 800 });
    const dialog = await openTryIt(page, 'rowszeins-delight', /Record a sale/);
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(dialog).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(study(page, featuredSoftware.title)).toBeVisible();
  });

  test('a name in the index opens its study, shows its address, and Back and Forward follow it', async ({ page }) => {
    const first = caseStudies[0];
    await page.goto('/');
    for (const project of caseStudies) {
      await expect(page.locator('#index').getByRole('link', { name: new RegExp(project.title) })).toHaveAttribute('href', project.caseStudy);
    }
    await page.locator(`#index a[href="${first.caseStudy}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${first.caseStudy}$`));
    await expect(study(page, first.title)).toBeVisible();
    await expect(counter(page)).toHaveText(new RegExp(`^01 / `));
    await expect(page.getByRole('button', { name: 'Return' })).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(study(page, first.title)).toHaveCount(0);

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${first.caseStudy}$`));
    await expect(study(page, first.title)).toBeVisible();
  });

  test('Return and Escape close the study and give focus back to its name', async ({ page }) => {
    const project = caseStudies[1];
    await page.goto('/');
    const name = page.locator(`#index a[href="${project.caseStudy}"]`);
    await name.click();
    await expect(study(page, project.title)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/$/);
    await expect(name).toBeFocused();

    await name.click();
    await page.getByRole('button', { name: 'Return' }).click();
    await expect(study(page, project.title)).toHaveCount(0);
    await expect(name).toBeFocused();
  });

  test('Next opens the following case study in its place', async ({ page }) => {
    const [first, second] = caseStudies;
    await page.goto(first.caseStudy);
    await page.getByRole('button', { name: `Next study: ${second.title}` }).click();
    await expect(page).toHaveURL(new RegExp(`${second.caseStudy}$`));
    await expect(study(page, second.title)).toBeVisible();
    await expect(counter(page)).toHaveText(/^01 \/ /);
  });

  test('scrolling moves through every chapter in order, then on to Services', async ({ page }) => {
    test.skip(isStacked(page), 'Phones stack the chapters; checked below.');
    await page.goto(featuredSoftware.caseStudy!);
    const count = await chapters(page).count();
    expect(count).toBeGreaterThan(4);
    for (let i = 0; i < count; i++) {
      await restOnChapter(page, i);
      await expect(counter(page)).toHaveText(`${pad(i + 1)} / ${pad(count)}`);
      await expect(chapters(page).nth(i).locator('h2, h3').first()).toBeInViewport();
    }
    const shown = await page.locator('[data-slab] img').evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).currentSrc));
    expect(shown.some((src) => decodeURIComponent(src).includes('rowszeins-delight'))).toBe(true);

    await page.evaluate(() => scrollBy({ top: innerHeight * 1.2, behavior: 'instant' }));
    await expect(page).toHaveURL(/\/$/);
    await expect(study(page, featuredSoftware.title)).toHaveCount(0);
    await expect(page.locator('#services')).toBeInViewport();
  });

  test('tabbing to a chapter off to the side brings it into view', async ({ page }) => {
    test.skip(isStacked(page), 'Keyboard order across the slide is checked on wide screens.');
    await page.goto(featuredWebsite.caseStudy!);
    await chapters(page).first().locator('a').first().focus();
    const last = chapters(page).last();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const inLast = await page.evaluate(() => document.activeElement?.closest('[data-chapter]')?.getAttribute('data-chapter'));
      if (inLast === 'try-it') break;
    }
    const focused = page.locator(':focus');
    await expect(focused).toBeInViewport();
    await expect(last).toBeInViewport();
  });

  test('with reduced motion the chapters change in whole steps, without sliding', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(featuredSoftware.caseStudy!);
    await page.evaluate(() => {
      const index = document.getElementById('index')!;
      const count = index.querySelectorAll('[data-chapter]').length;
      scrollTo({ top: ((index.offsetHeight - innerHeight) * 1.4) / (count - 1), behavior: 'instant' });
    });
    await expect
      .poll(() => page.locator('[data-chapter]').first().locator('..').evaluate((rail) => (rail as HTMLElement).style.transform))
      .toMatch(/^translate3d\(-(100|200)(\.0+)?%/);
    await context.close();
  });

  /** Each chapter's content against the chapter's box: how far it reaches past the top and past the bottom. */
  const spill = (page: Page) =>
    chapters(page).evaluateAll((els) =>
      els.map((ch) => {
        const box = ch.getBoundingClientRect();
        const kids = [...ch.children].filter((k) => (k as HTMLElement).offsetParent !== null).map((k) => k.getBoundingClientRect());
        const top = Math.min(...kids.map((r) => r.top));
        const bottom = Math.max(...kids.map((r) => r.bottom));
        const scrolls = getComputedStyle(ch).overflowY === 'auto' && ch.scrollHeight > ch.clientHeight;
        return { id: (ch as HTMLElement).dataset.chapter, above: Math.round(box.top - top), below: Math.round(bottom - box.bottom), scrolls };
      }),
    );

  // A chapter too tall for a short or scaled screen starts at its top and scrolls within itself; it is
  // never centred past both edges, which cut the title off with no way to reach it.
  test('on any screen, no chapter is cut off: one too tall starts at the top and scrolls', async ({ page }) => {
    test.skip(isStacked(page), 'Wide screens only.');
    for (const [width, height] of [[1024, 600], [1280, 600], [1366, 650], [1500, 820]]) {
      await page.setViewportSize({ width, height });
      for (const project of caseStudies) {
        await page.goto(project.caseStudy);
        for (const ch of await spill(page)) {
          expect(ch.above, `${project.title} ${ch.id} at ${width}x${height}: cut off above`).toBeLessThanOrEqual(1);
          if (ch.below > 1) expect(ch.scrolls, `${project.title} ${ch.id} at ${width}x${height}: cut off below`).toBe(true);
        }
      }
    }
  });

  test('the study fits common laptop and tablet screens without a chapter needing to scroll', async ({ page }) => {
    test.skip(isStacked(page), 'Wide screens only.');
    // 1500x820 is a 1920x1080 screen at 125% scaling, under the browser's toolbars.
    for (const [width, height] of [[1280, 720], [1024, 768], [1440, 900], [1500, 820], [1745, 820]]) {
      await page.setViewportSize({ width, height });
      for (const project of caseStudies) {
        await page.goto(project.caseStudy);
        const cut = (await spill(page)).filter((ch) => ch.above > 1 || ch.below > 1).map((ch) => ch.id);
        expect(cut, `${project.title} at ${width}x${height}`).toEqual([]);
      }
    }
  });
});

test.describe('Case studies: reading sideways', () => {
  test.skip(({ isMobile }) => isMobile, 'Chapters slide sideways from tablet width.');
  const bar = (page: Page) => page.locator('[data-case] [data-bar]');
  const prev = (page: Page) => bar(page).getByRole('button', { name: /^Previous chapter/ });
  // On the first chapter, until the reader moves, the next-chapter button carries the hint.
  const next = (page: Page) => bar(page).getByRole('button', { name: /Next chapter/ });
  const hint = (page: Page) => bar(page).locator('[data-hint]');

  test('the chapters answer the first stretch of scroll, without a dead stop', async ({ page }) => {
    await page.goto(featuredSoftware.caseStudy!);
    await page.evaluate(() => {
      const index = document.getElementById('index')!;
      const count = index.querySelectorAll('[data-chapter]').length;
      const stretch = (index.offsetHeight - innerHeight) / (count - 1);
      scrollTo({ top: index.getBoundingClientRect().top + scrollY + stretch * 0.25, behavior: 'instant' });
    });
    await expect
      .poll(() => page.locator('[data-chapter]').first().locator('..').evaluate((rail) => (rail as HTMLElement).style.transform))
      .not.toMatch(/^translate3d\(-?0(\.0+)?%/);
  });

  test('the arrows step a chapter either way, name where they lead, and stop at the ends', async ({ page }) => {
    await page.goto(featuredSoftware.caseStudy!);
    const total = await chapters(page).count();
    await expect(next(page)).toHaveAccessibleName(/Next chapter: In three figures$/);
    await next(page).click();
    await expect(counter(page)).toHaveText(`02 / ${pad(total)}`);
    await expect(chapters(page).nth(1)).toBeInViewport();
    await expect(prev(page)).toHaveAccessibleName('Previous chapter: At a glance');
    await prev(page).click();
    await expect(counter(page)).toHaveText(`01 / ${pad(total)}`);
    await expect(prev(page)).toBeDisabled();
    await restOnChapter(page, total - 1);
    await expect(next(page)).toBeDisabled();
    for (const button of [prev(page), next(page)]) {
      const box = (await button.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
  });

  test('the arrow keys step a chapter, but not while typing or in a dialog', async ({ page }) => {
    await page.goto(featuredSoftware.caseStudy!);
    // The keys are read once the page's script has opened the study.
    await expect(page.locator('#index:not([data-case-initial])')).toBeAttached();
    const total = await chapters(page).count();
    await page.keyboard.press('ArrowRight');
    await expect(counter(page)).toHaveText(`02 / ${pad(total)}`);
    await page.keyboard.press('ArrowLeft');
    await expect(counter(page)).toHaveText(`01 / ${pad(total)}`);
    await page.getByRole('navigation', { name: 'Site' }).getByRole('button', { name: 'Ask about my work' }).click();
    await page.getByRole('textbox', { name: 'Your question' }).press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(counter(page)).toHaveText(`01 / ${pad(total)}`);
  });

  test('a sideways swipe or Shift and the wheel moves the chapters', async ({ page }) => {
    await page.goto(featuredSoftware.caseStudy!);
    const total = await chapters(page).count();
    const box = (await page.locator('[data-case] [data-chapter]').first().boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(box.width / 4, 0);
    await expect(counter(page)).toHaveText(`02 / ${pad(total)}`);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(-box.width / 4, 0);
    await expect(counter(page)).toHaveText(`01 / ${pad(total)}`);
  });

  test('the first chapter says how to read on, and the hint goes once the reader moves', async ({ page }) => {
    await page.goto(featuredSoftware.caseStudy!);
    await expect(hint(page)).toBeVisible();
    await expect(hint(page)).toHaveText(/Scroll or swipe/);
    await next(page).click();
    await expect(hint(page)).toBeHidden();
    await prev(page).click();
    await expect(counter(page)).toHaveText(/^01/);
    await expect(hint(page), 'once moved, it stays gone').toBeHidden();
  });
});

test.describe('Case studies: full notes', () => {
  test('beside the slab, the full notes open in a side panel and Escape returns to the link', async ({ page }) => {
    test.skip(isStacked(page), 'Wide screens.');
    await page.goto(featuredSoftware.caseStudy!);
    const i = await chapters(page).evaluateAll((els) => els.findIndex((e) => (e as HTMLElement).dataset.chapter === 'put-together'));
    await restOnChapter(page, i);
    const toggle = page.locator('[data-chapter="put-together"] summary');
    await toggle.click();
    const notes = page.getByRole('dialog', { name: 'How it is put together: the full notes' });
    await expect(notes).toBeVisible();
    await expect(notes.getByRole('table', { name: 'Permissions by role' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(notes).toBeHidden();
    await expect(toggle).toBeFocused();
    // Escape closed only the notes, not the study.
    await expect(study(page, featuredSoftware.title)).toBeVisible();
  });

  test('on phones the full notes open in place, under the short version', async ({ page }) => {
    test.skip(!isStacked(page), 'Phones.');
    await page.goto('/work/quickaid');
    const chapter = page.locator('[data-chapter="map"]');
    await chapter.getByText('Read the full notes').click();
    await expect(chapter.locator('details')).toHaveAttribute('open', '');
    await expect(chapter.getByText('Signed-in staff see the map')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
});

test.describe('Case studies: phones', () => {
  for (const width of [320, 360, 390, 430]) {
    test(`chapters stack with no sideways scrolling at ${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Widths are set explicitly.');
      await page.setViewportSize({ width, height: 844 });
      for (const project of caseStudies) {
        await page.goto(project.caseStudy);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, project.title).toBe(0);
        const tops = await chapters(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
        for (let i = 1; i < tops.length; i++) expect(tops[i], `${project.title} chapter ${i}`).toBeGreaterThan(tops[i - 1]);
      }
    });
  }

  for (const width of [768, 1024, 1440, 1920]) {
    test(`nothing reaches past the edge at ${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Widths are set explicitly.');
      await page.setViewportSize({ width, height: 900 });
      for (const project of caseStudies) {
        await page.goto(project.caseStudy);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), project.title).toBe(0);
        const wide = await chapters(page).first().locator('h2').evaluate((h) => h.scrollWidth - h.clientWidth);
        expect(wide, `${project.title} title`).toBeLessThanOrEqual(1);
      }
    });
  }
});

test.describe('Case studies without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every case study renders with all its chapters readable, notes one click away', async ({ page }) => {
    for (const project of caseStudies) {
      await page.goto(project.caseStudy);
      await expect(page.getByRole('heading', { level: 2, name: project.title })).toBeVisible();
      for (const chapter of await page.locator('[data-chapter]:not([data-chapter="try-it"])').all()) await expect(chapter.locator('h2, h3').first()).toBeVisible();
      await expect(page.locator('[data-chapter="try-it"]')).toBeHidden();
    }
    await page.goto('/work/quickaid');
    const chapter = page.locator('[data-chapter="map"]');
    await chapter.getByText('Read the full notes').click();
    await expect(chapter.getByText('Signed-in staff see the map')).toBeVisible();
  });
});

test.describe('Case studies: Try it', () => {
  test('each piece opens full-screen, and Close returns to its button', async ({ page }) => {
    const dialog = await openTryIt(page, 'rowszeins-delight', /Record a sale/);
    await expect(dialog.getByRole('heading', { level: 2, name: 'Try it: record a sale' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('[data-chapter="try-it"]').getByRole('button', { name: /Record a sale/ })).toBeFocused();
    await expect(study(page, featuredSoftware.title)).toBeVisible();
  });

  test('the pieces open in the study’s own colours', async ({ page }) => {
    const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
    const dialog = await openTryIt(page, 'rowszeins-delight', /Record a sale/);
    await expect(dialog).toHaveCSS('background-color', rgb(featuredSoftware.index.bg));
    await expect(dialog).toHaveCSS('color', rgb(featuredSoftware.index.ink));
  });

  // The glide once faded and slid the very box the study moves aside, and on finishing put it back
  // over the text: a new chapter's picture must change in place, beside the study.
  test('a new chapter changes the picture where the slab stands, beside the study', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The slab sits beside the study from tablet width.');
    await page.goto('/work/sentinel-fs');
    const stage = page.locator('[data-slab] [data-stage]');
    const centre = async () => {
      const box = (await stage.boundingBox())!;
      return (box.x + box.width / 2) / page.viewportSize()!.width;
    };
    await expect.poll(centre).toBeLessThan(0.5);
    for (let i = 0; i < 3; i++) {
      await page.locator('[data-case] [data-bar]').getByRole('button', { name: /Next chapter/ }).click();
      await page.waitForTimeout(900);
      expect(await centre(), `after chapter ${i + 2}`).toBeLessThan(0.5);
    }
  });

  test('the slab, moved aside, leaves the pointer to the study under its old place', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The slab sits beside the study from tablet width.');
    for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(size);
      await page.goto('/work/rowszeins-delight');
      await restOnChapter(page, (await chapters(page).count()) - 1);
      const buttons = page.locator('[data-chapter="try-it"] li button');
      await expect(buttons.first()).toBeInViewport();
      const hits = await buttons.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }),
      );
      expect(hits, `every Try it button takes its own click at ${size.width}×${size.height}`).toEqual(hits.map(() => true));
    }
  });
});

// The slab's first picture is the largest thing on the first screen: the page as sent must already
// show the open study's own picture, and ask for it first, rather than the first project's.
test('a study’s address sends its own picture on the slab, asked for first', async ({ request }) => {
  for (const project of caseStudies) {
    const html = await (await request.get(project.caseStudy)).text();
    // Each study's pictures are kept under /work/<slug>/.
    const hero = encodeURIComponent(`/work/${project.slug}/`);
    const preloads = [...html.matchAll(/<link rel="preload" as="image"[^>]*>/g)].map((m) => m[0]);
    expect(preloads.some((link) => link.includes(hero)), `${project.title}: its picture is preloaded`).toBe(true);
    const slab = /<img[^>]*class="Slab_image[^"]*"[^>]*>/.exec(html)![0];
    expect(slab, `${project.title}: the slab shows its picture`).toContain(hero);
    expect(slab, `${project.title}: the picture is urgent`).toMatch(/fetchPriority="high"/i);
  }
});

// Every study's Try it pieces (live demos, traces, viewers) are code no one needs until they open
// one: a page downloads a piece's code only when its dialog opens, not with the page.
test.describe('Case studies: Try it pieces load when opened', () => {
  /** Collects the text of every script the page downloads. */
  const scripts = (page: Page) => {
    const bodies: Promise<string>[] = [];
    page.on('response', (response) => {
      if (response.request().resourceType() === 'script') bodies.push(response.text().catch(() => ''));
    });
    return async () => (await Promise.all(bodies)).join('\n');
  };

  test('the homepage downloads none of them', async ({ page }) => {
    const loaded = scripts(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const code = await loaded();
    expect(code.length).toBeGreaterThan(0);
    for (const marker of ['Locked for update', 'Geocoding confidence']) expect(code.includes(marker), `${marker} is in the homepage's scripts`).toBe(false);
  });

  test('a study downloads its piece when the piece is opened', async ({ page }) => {
    const loaded = scripts(page);
    const dialog = await openTryIt(page, 'rowszeins-delight', /One sale, traced/);
    await expect(dialog).toContainText('Locked for update');
    expect((await loaded()).includes('Locked for update'), 'the sale trace’s code was downloaded').toBe(true);
  });

  test('a piece that cannot download says so, and the page carries on', async ({ page, request }) => {
    const html = await (await request.get('/work/rowszeins-delight')).text();
    const initial = new Set([...html.matchAll(/\/_next\/static\/chunks\/[^"']+\.js/g)].map((m) => m[0]));
    await page.route('**/_next/static/chunks/**', (route) =>
      initial.has(new URL(route.request().url()).pathname) ? route.continue() : route.abort(),
    );
    const dialog = await openTryIt(page, 'rowszeins-delight', /One sale, traced/);
    await expect(dialog.getByRole('status')).toHaveText(/couldn’t load/i);
    await expect(page.getByText(/Application error/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('Rowszein’s Delight: the sale trace', () => {
  test('every step is readable as text, with its tables and its test', async ({ page }) => {
    const dialog = await openTryIt(page, 'rowszeins-delight', /One sale, traced/);
    const steps = dialog.locator('ol > li');
    await expect(steps).toHaveCount(traceSteps.length);
    for (const [i, step] of traceSteps.entries()) {
      await expect(steps.nth(i).getByRole('heading', { level: 3 })).toHaveText(step.title);
      await expect(steps.nth(i)).toContainText(step.test);
    }
  });

  test('the drawing follows the step in the middle of the screen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The drawing is shown on wide screens.');
    const dialog = await openTryIt(page, 'rowszeins-delight', /One sale, traced/);
    const steps = dialog.locator('ol > li');
    const recipe = dialog.locator('li[data-touch]:has(> span:text-is("Recipe"))');
    await steps.nth(2).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(steps.nth(2)).toHaveAttribute('data-active', 'true');
    expect(await recipe.getAttribute('data-touch')).toBe('none');
    await steps.nth(3).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(steps.nth(3)).toHaveAttribute('data-active', 'true');
    expect(await recipe.getAttribute('data-touch')).toBe('read');
  });
});

test.describe('QuickAid: where a point on the map comes from', () => {
  test('the overview draws every reference point inside the area, with an accessible summary', async ({ page }) => {
    const dialog = await openTryIt(page, 'quickaid', /reference points/);
    const map = dialog.getByRole('img', { name: /Map of the 168 barangay reference points/ });
    await expect(map).toBeVisible();
    expect(await map.locator('circle[data-id]').count()).toBe(165);
    await expect(map).toContainText('3 points about');
  });

  test('choosing a barangay with the keyboard updates the read-out and the close-up', async ({ page }) => {
    const dialog = await openTryIt(page, 'quickaid', /reference points/);
    await expect(dialog.getByRole('heading', { level: 3, name: 'Bignay 2, Sariaya' })).toBeVisible();
    const town = dialog.getByRole('combobox', { name: 'Municipality' });
    await town.focus();
    await town.selectOption('Dolores');
    await dialog.getByRole('combobox', { name: 'Barangay' }).selectOption({ label: 'Kinabuhayan' });
    await expect(dialog.getByRole('heading', { level: 3, name: 'Kinabuhayan, Dolores' })).toBeVisible();
    await expect(dialog.getByText(/° N, .*° E/)).toBeVisible();
    await expect(dialog.getByRole('img', { name: /Close-up of Kinabuhayan/ }).locator('g circle')).toHaveCount(8);
  });

  test('a far-off reference point explains itself', async ({ page }) => {
    const dialog = await openTryIt(page, 'quickaid', /reference points/);
    await dialog.getByRole('combobox', { name: 'Municipality' }).selectOption('Lucena City');
    await dialog.getByRole('combobox', { name: 'Barangay' }).selectOption({ label: 'Barangay 5' });
    await expect(dialog.getByText(/about \d{2,3} km from Lucena City/)).toBeVisible();
  });
});

test.describe('This site case study', () => {
  test('quotes the owner and never shows prices, limit numbers or internal names', async ({ page }) => {
    await page.goto('/work/this-site');
    const region = study(page, 'This site');
    await expect(region.locator('blockquote')).toContainText('This is what I can build, especially with AI.');
    const text = ((await region.textContent()) ?? '').toLowerCase();
    for (const banned of ['₱', 'us$', 'usd', 'assistant:enabled', 'inquiry:enabled', '400 a day', '30 a day', '10 per', '3 an hour', 'per hour']) {
      expect(text, banned).not.toContain(banned);
    }
  });

  test('"Ask the assistant" opens the assistant in place and returns focus', async ({ page }) => {
    await page.goto('/work/this-site');
    const button = page.locator('[data-chapter="assistant"]').getByRole('button', { name: 'Ask the assistant' });
    if (!isStacked(page)) {
      const i = await chapters(page).evaluateAll((els) => els.findIndex((e) => (e as HTMLElement).dataset.chapter === 'assistant'));
      await restOnChapter(page, i);
    }
    await button.click();
    await expect(page.getByRole('dialog', { name: 'Ask about my work' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  });

  test('the question trace names every step and its parts in text', async ({ page }) => {
    const dialog = await openTryIt(page, 'this-site', /One question, followed/);
    const steps = dialog.locator('[data-trace-step]');
    await expect(steps).toHaveCount(6);
    for (const step of await steps.all()) {
      await expect(step.getByRole('heading', { level: 3 })).toBeVisible();
      await expect(step.getByRole('list', { name: 'Parts involved' }).getByRole('listitem').first()).toBeVisible();
    }
  });

  test('the step in the middle of the screen is the active one, even after a jump', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The drawing is shown from large screens up.');
    const dialog = await openTryIt(page, 'this-site', /One question, followed/);
    const last = dialog.locator('[data-trace-step]').last();
    await last.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(last).toHaveAttribute('data-active', 'true');
    await expect(dialog.locator('[data-trace-drawing] [data-part="page"]')).toHaveAttribute('data-on', 'true');
    await expect(dialog.locator('[data-trace-drawing] [data-part="model"]')).toHaveAttribute('data-on', 'false');
  });

  test('the trace fits a phone without sideways scrolling', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Phone width.');
    const dialog = await openTryIt(page, 'this-site', /One question, followed/);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });

  test('claims only what the code does, notes included', async ({ page }) => {
    await page.goto('/work/this-site');
    const text = (await study(page, 'This site').textContent()) ?? '';
    for (const overstated of [
      'never knows more or less',
      'only if the first is overloaded,',
      'only when the first is overloaded',
      'survives closing the page',
      'borrow the assistant',
      'never loses a lead',
      'Nothing a visitor types is stored',
      'already filled in',
      'each can say no',
      'costs nothing per visit',
    ]) {
      expect(text, overstated).not.toContain(overstated);
    }
    expect(text).toContain('overloaded, returns no answer or is still silent after 3.5 seconds');
  });
});

test.describe('The work page was retired', () => {
  test('/work sends visitors to the homepage', async ({ page }) => {
    const response = await page.goto('/work');
    expect(response?.url()).toMatch(/\/$/);
  });

  test('an old link to one project opens it in the homepage index', async ({ page }) => {
    const project = projects.find((p) => !p.caseStudy)!;
    await page.goto(`/work#work-${project.slug}`);
    await expect(page).toHaveURL(new RegExp(`/#work-${project.slug}$`));
    await expect(page.getByRole('region', { name: project.title })).toBeVisible();
  });
});

test.describe('Rowszein’s Delight: the guided tour', () => {
  const steps = featuredSoftware.walkthrough!;
  const openTour = async (page: Page) => (await openTryIt(page, 'rowszeins-delight', /The guided tour/)).getByRole('region', { name: `Guided tour of ${featuredSoftware.title}` });

  test('moves through steps with buttons and the keyboard', async ({ page }) => {
    const tour = await openTour(page);
    const caption = tour.getByRole('heading', { level: 4 });
    await expect(caption).toHaveText(steps[0].title);
    await expect(tour.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await expect(tour.getByText(`Up next: ${steps[1].title}`)).toBeVisible();
    const next = tour.getByRole('button', { name: 'Next', exact: true });
    expect((await next.boundingBox())!.height).toBeLessThanOrEqual(48);
    await next.click();
    await expect(caption).toHaveText(steps[1].title);

    await tour.locator('[tabindex="0"]').focus();
    await page.keyboard.press('End');
    await expect(caption).toHaveText(steps.at(-1)!.title);
    await expect(tour.getByRole('button', { name: /^Next/ })).toHaveCount(0);
    await page.keyboard.press('ArrowLeft');
    await expect(caption).toHaveText(steps.at(-2)!.title);
    await page.keyboard.press('Home');
    await expect(caption).toHaveText(steps[0].title);
    await expect(tour.getByText('Demonstration data')).toBeVisible();
  });

  test('steps are arranged as a sequence around the current one', async ({ page }) => {
    const tour = await openTour(page);
    await tour.getByRole('button', { name: 'Next' }).click();
    await tour.getByRole('button', { name: 'Next' }).click();
    const positions = await tour.locator('[data-pos]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pos')));
    expect(positions).toEqual(['before', 'before', 'current', ...Array<string>(steps.length - 3).fill('after')]);
  });

  test('shows one step at a time, with progress segments that jump and a note that opens', async ({ page }) => {
    const tour = await openTour(page);
    for (const later of steps.slice(2)) await expect(tour.getByText(later.title, { exact: true })).toHaveCount(0);
    await expect(tour.getByText(`01 / ${pad(steps.length)}`)).toBeVisible();
    const segment = tour.getByRole('button', { name: `Go to step 4: ${steps[3].title}` });
    await segment.click();
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[3].title);
    await expect(segment).toHaveAttribute('aria-current', 'step');
    await tour.getByText('How it works').click();
    await expect(tour.getByText(steps[3].detail)).toBeVisible();
  });

  test('the last step offers to start again', async ({ page }) => {
    const tour = await openTour(page);
    await tour.getByRole('button', { name: `Go to step ${steps.length}: ${steps.at(-1)!.title}` }).click();
    await tour.getByRole('button', { name: 'Start again' }).click();
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[0].title);
  });

  test('swipes between steps on touch screens', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Swipe is a touch interaction.');
    const tour = await openTour(page);
    const stage = tour.locator('[tabindex="0"]');
    const box = (await stage.boundingBox())!;
    const y = box.y + box.height / 2;
    await stage.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: box.x + box.width * 0.8, clientY: y });
    await stage.dispatchEvent('pointerup', { pointerType: 'touch', clientX: box.x + box.width * 0.2, clientY: y });
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[1].title);
  });

  test('the tour’s controls fit on common laptop screens without scrolling', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Laptop and desktop heights.');
    for (const [width, height] of [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      const tour = await openTour(page);
      expect(await tour.locator('[tabindex="0"]').evaluate((el) => el.getBoundingClientRect().width), `${width}x${height}`).toBeGreaterThan(600);
      await expect(tour.locator('nav'), `${width}x${height}`).toBeInViewport();
    }
  });
});

test.describe('Thread & Form: the full-length preview', () => {
  const openViewer = async (page: Page) => {
    const dialog = await openTryIt(page, 'thread-and-form', /The whole front page/);
    const slider = dialog.getByRole('slider', { name: `Scroll position in the ${featuredWebsite.title} page` });
    await slider.scrollIntoViewIfNeeded();
    await expect(slider).toHaveAttribute('aria-disabled', 'false', { timeout: 20_000 });
    return { dialog, slider };
  };

  test('responds to the keyboard', async ({ page }) => {
    const { slider } = await openViewer(page);
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Bottom of the page');
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Top of the page');
  });

  test('can be dragged with a mouse without selecting text', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Mouse drag is a desktop interaction.');
    const { slider } = await openViewer(page);
    const rail = (await slider.boundingBox())!;
    await page.mouse.move(rail.x + rail.width / 2, rail.y + 10);
    await page.mouse.down();
    await page.mouse.move(rail.x + rail.width / 2, rail.y + rail.height + 40, { steps: 8 });
    await page.mouse.up();
    await expect(slider).toHaveAttribute('aria-valuetext', 'Bottom of the page');
    expect(await page.evaluate(() => String(window.getSelection()).length)).toBe(0);
  });

  test('preview size follows the screen and only that capture downloads', async ({ page, isMobile }) => {
    const requested: string[] = [];
    page.on('request', (req) => {
      const url = decodeURIComponent(req.url());
      if (/(desktop|phone)-full/.test(url)) requested.push(url);
    });
    const { dialog } = await openViewer(page);
    await expect(dialog.getByRole('button', { name: isMobile ? 'Phone' : 'Desktop', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(requested.some((url) => url.includes(isMobile ? 'desktop-full' : 'phone-full'))).toBe(false);
  });

  test('auto-scroll is hidden when the visitor prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { dialog } = await openViewer(page);
    await expect(dialog.getByRole('button', { name: 'Auto-scroll' })).toBeHidden();
  });
});
