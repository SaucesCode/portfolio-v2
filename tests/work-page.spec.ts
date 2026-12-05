import { expect, test, type Page } from '@playwright/test';
import { caseStudies, projects } from '../src/data/projects';
import { site } from '../src/data/site';

/** The order the work page promises: the case studies, then everything else as the registry lists it. */
const others = projects.filter((project) => !project.caseStudy);
const ordered = [...caseStudies, ...others];

type Node = Record<string, unknown> & { '@type'?: string; '@id'?: string };

const jsonLdGraph = (page: Page) =>
  page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => scripts.flatMap((s) => JSON.parse(s.textContent ?? '{}')['@graph'] ?? [])) as Promise<Node[]>;

test.describe('Work page', () => {
  test('the work page lists every project, case studies first', async ({ page }) => {
    const response = await page.goto('/work');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work');

    const sheet = page.locator('#work');
    const titles = await sheet
      .locator('article[id^="work-"]')
      .evaluateAll((items) => items.map((item) => item.querySelector('h2, h3, h4')?.textContent?.trim()));
    expect(titles).toEqual(ordered.map((project) => project.title));

    for (const project of caseStudies) {
      await expect(
        sheet.locator(`#work-${project.slug}`).getByRole('link', { name: `Read the case study: ${project.title}` }),
      ).toHaveAttribute('href', project.caseStudy);
    }
    // A website's closed preview dialog repeats its details, so only what is on screen counts.
    for (const project of ordered.filter((p) => !p.caseStudy)) {
      const item = sheet.locator(`#work-${project.slug}`);
      await expect(item.getByText(project.provenance, { exact: false }).filter({ visible: true })).toHaveCount(1);
      await expect(item.locator(`a[href="${project.links[0].href}"]`).filter({ visible: true })).toHaveCount(1);
    }
  });

  test('the work page is a drawing sheet with a title strip', async ({ page }) => {
    await page.goto('/work');
    const sheet = page.getByRole('region', { name: 'Work' });
    await expect(sheet).toHaveAttribute('id', 'work');

    const strip = sheet.locator(':scope > header');
    await expect(strip).toContainText('SHEET 01', { useInnerText: true });
    await expect(strip).toContainText('WORK', { useInnerText: true });
    await expect(strip).toContainText(`${projects.length} PROJECTS`, { useInnerText: true });

    const fonts = await page.evaluate(() => ({
      strip: getComputedStyle(document.querySelector('#work > header')!).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
    }));
    expect(fonts.strip).toMatch(/IBM[ _]Plex[ _]Mono/);
    expect(fonts.body).not.toMatch(/Mono/);

    // The drawing grid lies on the sheet itself.
    expect(await sheet.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('linear-gradient');
  });

  test('the work page has its own metadata and structured data', async ({ page, request }) => {
    await page.goto('/work');
    await expect(page).toHaveTitle(`Work | ${site.name}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{80,}/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/work$/);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', /\/work$/);

    for (const property of ['og:image', 'twitter:image']) {
      const attribute = property.startsWith('og') ? 'property' : 'name';
      const imageUrl = await page.locator(`meta[${attribute}="${property}"]`).first().getAttribute('content');
      const image = await request.get(new URL(imageUrl!).pathname + new URL(imageUrl!).search);
      expect(image.headers()['content-type'], property).toBe('image/png');
    }

    const graph = await jsonLdGraph(page);
    const byId = (ref: unknown) => graph.find((node) => node['@id'] === (ref as Node)?.['@id']) ?? (ref as Node);
    const person = graph.find((node) => node['@type'] === 'Person')!;
    const website = graph.find((node) => node['@type'] === 'WebSite')!;

    const collection = graph.find((node) => node['@type'] === 'CollectionPage')!;
    expect(collection).toBeTruthy();
    expect((collection.isPartOf as Node)['@id']).toBe(website['@id']);
    expect((collection.author as Node)['@id']).toBe(person['@id']);

    const list = byId(collection.mainEntity);
    expect(list['@type']).toBe('ItemList');
    const items = list.itemListElement as Node[];
    expect(items).toHaveLength(projects.length);
    expect(items.every((item) => item['@type'] === 'ListItem')).toBe(true);
    expect(items.map((item) => item.position)).toEqual(ordered.map((_, index) => index + 1));
    expect(items.map((item) => item.name)).toEqual(ordered.map((project) => project.title));

    const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList')!;
    const crumbs = breadcrumb.itemListElement as Node[];
    expect(crumbs.at(-1)!.name).toBe('Work');
    expect(crumbs.at(-1)!.item).toMatch(/\/work$/);

    // Prices are discussed per project, never published.
    expect(JSON.stringify(graph)).not.toMatch(/price/i);

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toMatch(/\/work<\/loc>/);
  });

  test('the work page outline never skips a level, and nothing overflows sideways', async ({ page }) => {
    await page.goto('/work');
    const levels = await page.locator('main h1, main h2, main h3, main h4, footer h2').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  });
});

// Moved from the homepage, which hands its gallery to this page.
test.describe('Work gallery', () => {
  test('shows the case studies as cards and the rest as a short list', async ({ page }) => {
    await page.goto('/work');
    const gallery = page.locator('#work');
    const cards = gallery.locator(':scope ul').first().locator(':scope > li');
    await expect(cards).toHaveCount(caseStudies.length);
    for (const card of await cards.all()) await expect(card.locator('img')).toHaveCount(1);
    await expect(gallery.getByRole('heading', { level: 2, name: 'More projects' })).toBeVisible();
    for (const project of others.filter((p) => p.tier !== 'list')) {
      await expect(gallery.locator(`#work-${project.slug} img`)).toHaveCount(1);
    }
    for (const project of others.filter((p) => p.tier === 'list')) {
      const item = gallery.locator(`#work-${project.slug}`);
      await expect(item.getByRole('heading', { level: 3, name: project.title })).toBeVisible();
      await expect(item.locator('img')).toHaveCount(0);
      for (const link of project.links) await expect(item.locator(`a[href="${link.href}"]`)).toBeVisible();
    }
    await expect(gallery.getByRole('button', { name: /^All work/ })).toHaveCount(0);

    const tileIds = await page.locator('#work ul > li article').evaluateAll((els) => els.map((el) => el.id));
    expect(tileIds).toHaveLength(projects.length);
    expect(new Set(tileIds).size).toBe(tileIds.length);
  });

  test('the default view mixes software and websites near the top', async ({ page }) => {
    await page.goto('/work');
    const firstFour = await page
      .locator('#work ul > li')
      .evaluateAll((els) => els.slice(0, 4).map((el) => el.getAttribute('data-category')));
    expect(firstFour).toContain('software');
    expect(firstFour).toContain('web');
  });

  test('every project shows its provenance and verified links', async ({ page }) => {
    await page.goto('/work');
    for (const project of projects) {
      const tile = page.locator(`#work-${project.slug}`);
      await expect(tile.getByRole('heading', { name: project.title })).toBeVisible();
      await expect(tile.getByText(`${project.medium}, ${project.year}`, { exact: true }).filter({ visible: true })).toHaveCount(1);
      await expect(tile.getByText(project.provenance, { exact: false }).filter({ visible: true })).toHaveCount(1);
      for (const link of project.links) {
        await expect(tile.locator(`a[href="${link.href}"]`).filter({ visible: true })).toHaveCount(1);
      }
    }
  });

  test('website projects open a full-page preview dialog and return focus', async ({ page }) => {
    await page.goto('/work');
    const project = others.find((p) => p.captures && p.brand)!;
    const trigger = page.getByRole('button', { name: `View the full ${project.title} page` });
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: project.title });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('slider')).toHaveAttribute('aria-disabled', 'false', { timeout: 20_000 });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe('Preview dialog on a small phone', () => {
  test('the preview dialog is usable on a small phone', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Small-screen dialog check.');
    await page.setViewportSize({ width: 344, height: 640 });
    await page.goto('/work');
    const project = others.find((p) => p.captures)!;
    await page.getByRole('button', { name: `View the full ${project.title} page` }).click();
    const dialog = page.getByRole('dialog', { name: project.title });
    await expect(dialog).toBeVisible();
    const close = dialog.getByRole('button', { name: 'Close preview' });
    // Measure once the sheet has finished growing out of its card.
    await expect.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(close).toBeInViewport();
    const closeBox = (await close.boundingBox())!;
    expect(closeBox.height).toBeGreaterThanOrEqual(44);
    const fits = await dialog.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.left >= 0 && r.right <= window.innerWidth && r.top >= 0 && r.bottom <= window.innerHeight;
    });
    expect(fits).toBe(true);
    await expect(dialog.getByRole('slider')).toHaveAttribute('aria-disabled', 'false', { timeout: 20_000 });
    await close.click();
    await expect(dialog).toBeHidden();
  });
});
