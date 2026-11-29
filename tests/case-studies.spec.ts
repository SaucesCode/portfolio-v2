import { expect, test, type Page } from '@playwright/test';
import { caseStudies, featuredSoftware, featuredWebsite, getCaseStudy } from '../src/data/projects';
import { traceSteps } from '../src/data/rowszein-trace';
import { site } from '../src/data/site';
import { terms } from '../src/data/terms';

const cases = [
  { slug: 'rowszeins-delight', cta: 'Need a system tailored to your business?', type: 'SoftwareApplication' },
  { slug: 'thread-and-form', cta: 'Have a website idea worth building?', type: 'CreativeWork' },
  { slug: 'quickaid', cta: 'Have data that belongs on a map?', type: 'SoftwareApplication' },
  { slug: 'this-site', cta: 'Want an assistant like this on your site?', type: 'WebSite' },
].map((entry) => ({ ...entry, project: getCaseStudy(entry.slug) }));

const viewerSlider = (page: Page) =>
  page.getByRole('slider', { name: `Scroll position in the ${featuredWebsite.title} page` });

const waitForFullPage = (slider: ReturnType<typeof viewerSlider>) =>
  expect(slider).toHaveAttribute('aria-disabled', 'false', { timeout: 20_000 });

const tourOf = (page: Page) => page.getByRole('region', { name: `Guided tour of ${featuredSoftware.title}` });

const steps = featuredSoftware.walkthrough!;

const jsonLdGraphs = (page: Page) =>
  page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent ?? '{}')['@graph'] ?? []).flat());

/** Collects every view-transition pseudo-element animation with a duration that runs from now on. */
const recordViewTransitions = (page: Page) =>
  page.evaluate(() => {
    const seen = new Set<string>();
    (window as unknown as { __vt: Set<string> }).__vt = seen;
    const tick = () => {
      for (const animation of document.getAnimations()) {
        const pseudo = (animation.effect as KeyframeEffect | null)?.pseudoElement;
        // React also adds zero-length helper animations to every transition; those never move anything.
        const moves = Number(animation.effect?.getComputedTiming().duration) > 0;
        if (pseudo?.startsWith('::view-transition') && moves) seen.add(pseudo);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

const recordedViewTransitions = (page: Page) =>
  page.evaluate(() => [...(window as unknown as { __vt: Set<string> }).__vt]);

test.describe('Case studies: content and SEO', () => {
  for (const { slug, project, cta, type } of cases) {
    test(`${project.title} loads directly with its own metadata`, async ({ page, request }) => {
      const response = await page.goto(project.caseStudy);
      expect(response?.status()).toBe(200);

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

      const graph = await jsonLdGraphs(page);
      const types = graph.map((node: { '@type'?: string }) => node['@type']);
      for (const expected of ['Article', type, 'SoftwareSourceCode', 'BreadcrumbList', 'Person']) expect(types).toContain(expected);
      const work = graph.find((node: { '@type'?: string }) => node['@type'] === type);
      expect(work.name).toBe(project.title);
      const crumbs = graph.find((node: { '@type'?: string }) => node['@type'] === 'BreadcrumbList');
      expect(crumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(['Work', project.title]);
      expect(crumbs.itemListElement[0].item).toMatch(/\/work$/);
      expect(crumbs.itemListElement[1].item).toMatch(new RegExp(`${project.caseStudy}$`));
      const article = graph.find((node: { '@type'?: string }) => node['@type'] === 'Article');
      expect(article.datePublished).toBe(project.caseStudyDates.published);
      expect(article.dateModified).toBe(project.caseStudyDates.updated);
      await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute('content', project.caseStudyDates.updated);
    });

    test(`${project.title} has one h1, ordered headings and described images`, async ({ page }) => {
      await page.goto(project.caseStudy);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.title);

      const levels = await page.locator('main h1, main h2, main h3, main h4, footer h2').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);

      const images = await page.locator('img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('alt')));
      expect(images.every((alt) => alt !== null)).toBe(true);
      const firstContentImage = page.locator('main figure img').first();
      await expect(firstContentImage).toHaveAttribute('alt', /.{40,}/);
    });

    test(`${project.title} ends with its own call to action and links onward`, async ({ page }) => {
      await page.goto(project.caseStudy);
      const footer = page.locator('#contact');
      await expect(footer.getByRole('heading', { level: 2 })).toHaveText(cta);
      const mailtos = await footer.locator('a[href^="mailto:"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      expect(mailtos.length).toBeGreaterThanOrEqual(2);
      for (const href of mailtos) expect(href).toMatch(new RegExp(`^mailto:${site.email}\\?subject=`));

      const other = caseStudies[(caseStudies.indexOf(project) + 1) % caseStudies.length];
      await expect(page.getByRole('navigation', { name: 'Next case study' }).getByRole('link', { name: new RegExp(other.title) })).toHaveAttribute(
        'href',
        other.caseStudy,
      );
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/work');
      await expect(page.getByRole('navigation', { name: 'Next case study' }).getByRole('link', { name: 'See all work' })).toHaveAttribute('href', '/work');
      for (const link of project.links) await expect(page.locator(`main a[href="${link.href}"]`).first()).toBeVisible();
    });

    test(`${project.title} lazy-loads imagery below the hero`, async ({ page }) => {
      await page.goto(project.caseStudy);
      const loading = await page.locator('main img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('loading')));
      expect(loading[0]).not.toBe('lazy');
      expect(loading.slice(1).every((value) => value === 'lazy')).toBe(true);
    });
  }

  test('the sitemap lists the homepage, the work page and exactly the case studies that exist', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
    expect(paths.sort()).toEqual(['/', '/work', ...caseStudies.map((p) => p.caseStudy)].sort());
    for (const path of paths) expect((await request.get(path)).status()).toBe(200);
    for (const project of caseStudies) {
      expect(xml).toContain(`${project.caseStudy}</loc>
<lastmod>${project.caseStudyDates.updated}`);
    }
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
    await expect(page.getByRole('banner').getByRole('link', { name: site.name })).toBeVisible();
    // The capsule buttons must be styled here too: the 404 route only receives the layout's stylesheet.
    const radius = await page.getByRole('main').getByRole('link', { name: 'Back to the homepage' }).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
    expect(radius).toBeGreaterThan(20);
  });

  test('no placeholder press quotes or client claims appear', async ({ page }) => {
    for (const { project } of cases) {
      await page.goto(project.caseStudy);
      const text = (await page.locator('main').innerText()).toLowerCase();
      for (const phrase of ['vogue', 'harper', 'awwwards', 'testimonial', 'our client', 'commissioned by']) expect(text, phrase).not.toContain(phrase);
    }
  });
});

test.describe('Case studies: navigation', () => {
  test('the homepage links to every case study, and back and forward work', async ({ page }) => {
    await page.goto('/');
    // Each case study is a project sheet on the work sheet.
    for (const project of caseStudies) {
      await expect(page.locator('#work').getByRole('link', { name: new RegExp(project.title) })).toHaveAttribute('href', project.caseStudy);
    }

    const first = caseStudies[0];
    const link = page.locator(`#work a[href="${first.caseStudy}"]`);
    await link.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => scrollY);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${first.caseStudy}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(first.title);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(10);

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(link).toBeInViewport();
    // Restored at once, not scrolled down to from the top of the page.
    await page.waitForTimeout(100);
    expect(Math.abs((await page.evaluate(() => scrollY)) - scrollBefore)).toBeLessThan(40);

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${first.caseStudy}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(first.title);
  });

  test('header links on a case study lead to the work page and back to homepage sections', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The section links are shown from tablet width up.');
    await page.goto(caseStudies[0].caseStudy);
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/work');
    await expect(nav.getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/#services');
    await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact');
    await nav.getByRole('link', { name: 'Services' }).click();
    await expect(page).toHaveURL(/\/#services$/);
    await expect(page.locator('#services')).toBeInViewport();
    await page.getByRole('banner').getByRole('link', { name: site.name }).click();
    await expect(page).toHaveURL(/#top$/);
  });

  test('keyboard: skip link reaches the case study content', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Keyboard navigation is checked on desktop.');
    await page.goto(caseStudies[1].caseStudy);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main-content$/);
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.closest('main') !== null);
    expect(focused).toBe(true);
  });

  test('following a case study link moves the project frame into place', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || isMobile, 'Checked where view transitions are supported, at desktop size.');
    await page.goto('/');
    const link = page.locator(`#work a[href="${caseStudies[0].caseStudy}"]`);
    await link.scrollIntoViewIfNeeded();
    await recordViewTransitions(page);
    await link.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect.poll(() => recordedViewTransitions(page)).toContain(`::view-transition-group(work-${caseStudies[0].slug})`);
  });

  test('with reduced motion, page changes do not animate', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'View transitions are checked in Chromium.');
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    const link = page.locator(`#work a[href="${caseStudies[1].caseStudy}"]`);
    await link.scrollIntoViewIfNeeded();
    await recordViewTransitions(page);
    await link.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(caseStudies[1].title);
    await page.waitForTimeout(600);
    const running = await page.evaluate(() =>
      document.getAnimations().filter((a) => Number(a.effect?.getComputedTiming().activeDuration) > 20).length,
    );
    expect(running).toBe(0);
    const vt = await page.evaluate(() =>
      [...(window as unknown as { __vt: Set<string> }).__vt].length,
    );
    expect(vt).toBe(0);
    await context.close();
  });
});

test.describe('Case studies: responsive', () => {
  for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
    test(`no sideways scrolling at ${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Widths are set explicitly.');
      await page.setViewportSize({ width, height: 900 });
      for (const project of caseStudies) {
        await page.goto(project.caseStudy);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, project.title).toBe(0);
        const offscreen = await page
          .locator('main h1, main h2, main h3, main a, main button, footer a')
          .evaluateAll((els) =>
            els
              .filter((el) => el.getBoundingClientRect().width > 0 && !el.classList.contains('sr-only'))
              .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1)
              .map((el) => el.textContent?.trim().slice(0, 30)),
          );
        expect(offscreen, project.title).toEqual([]);
      }
    });
  }
});

test.describe('Rowszein’s Delight: the sale trace', () => {
  test('every step is readable as text, with its tables and its test', async ({ page }) => {
    await page.goto('/work/rowszeins-delight');
    const steps = page.getByRole('region', { name: 'Following one sale through the system' }).locator('ol > li');
    await expect(steps).toHaveCount(traceSteps.length);
    for (const [i, step] of traceSteps.entries()) {
      await expect(steps.nth(i).getByRole('heading', { level: 3 })).toHaveText(step.title);
      await expect(steps.nth(i)).toContainText(step.test);
    }
  });

  test('the drawing follows the step in the middle of the screen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The drawing is shown on wide screens.');
    await page.goto('/work/rowszeins-delight');
    const steps = page.getByRole('region', { name: 'Following one sale through the system' }).locator('ol > li');
    // The table in the drawing, not the "Read: Recipe" chip in the step text.
    const recipe = page.locator('li[data-touch]:has(> span:text-is("Recipe"))');
    const recipeState = () => recipe.getAttribute('data-touch');

    await steps.nth(2).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(steps.nth(2)).toHaveAttribute('data-active', 'true');
    expect(await recipeState()).toBe('none');

    await steps.nth(3).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(steps.nth(3)).toHaveAttribute('data-active', 'true');
    expect(await recipeState()).toBe('read');
  });
});

test.describe('Case studies without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('both pages render their full content', async ({ page }) => {
    for (const project of caseStudies) {
      await page.goto(project.caseStudy);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(project.title);
      await expect(page.locator('#contact a[href^="mailto:"]').first()).toBeVisible();
    }
    await page.goto('/work/rowszeins-delight');
    for (const step of traceSteps) await expect(page.getByText(step.title)).toBeVisible();
  });
});

test.describe('QuickAid: where a point on the map comes from', () => {
  const region = (page: Page) => page.getByRole('region', { name: 'Where a point on the map comes from' });

  test('the overview draws every reference point inside the area, with an accessible summary', async ({ page }) => {
    await page.goto('/work/quickaid');
    const map = region(page).getByRole('img', { name: /Map of the 168 barangay reference points/ });
    await expect(map).toBeVisible();
    expect(await map.locator('circle[data-id]').count()).toBe(165);
    await expect(map).toContainText('3 points about');
  });

  test('choosing a barangay with the keyboard updates the read-out and the close-up', async ({ page }) => {
    await page.goto('/work/quickaid');
    const area = region(page);
    await expect(area.getByRole('heading', { level: 3, name: 'Bignay 2, Sariaya' })).toBeVisible();
    const town = area.getByRole('combobox', { name: 'Municipality' });
    await town.focus();
    await town.selectOption('Dolores');
    const barangay = area.getByRole('combobox', { name: 'Barangay' });
    await barangay.selectOption({ label: 'Kinabuhayan' });
    await expect(area.getByRole('heading', { level: 3, name: 'Kinabuhayan, Dolores' })).toBeVisible();
    await expect(area.getByText(/° N, .*° E/)).toBeVisible();
    await expect(area.getByRole('img', { name: /Close-up of Kinabuhayan/ }).locator('g circle')).toHaveCount(8);
  });

  test('a far-off reference point explains itself', async ({ page }) => {
    await page.goto('/work/quickaid');
    const area = region(page);
    await area.getByRole('combobox', { name: 'Municipality' }).selectOption('Lucena City');
    await area.getByRole('combobox', { name: 'Barangay' }).selectOption({ label: 'Barangay 5' });
    // The geocoder placed this barangay in Manila, roughly 100 km away.
    await expect(area.getByText(/about \d{2,3} km from Lucena City/)).toBeVisible();
  });
});

test.describe('Thread & Form on phones', () => {
  test('phones get the live demo’s own phone captures, desktops the desktop ones', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Widths are set explicitly.');
    const sources = () =>
      page.locator('main picture:not(#preview picture) img').evaluateAll((imgs) => imgs.slice(0, 3).map((img) => (img as HTMLImageElement).currentSrc));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/work/thread-and-form');
    await page.locator('main picture:not(#preview picture) img').nth(2).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await sources()).every((src) => /phone/.test(decodeURIComponent(src)))).toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work/thread-and-form');
    await page.locator('main picture:not(#preview picture) img').nth(2).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await sources()).every((src) => /desktop/.test(decodeURIComponent(src)))).toBe(true);
  });
});

test.describe('This site case study', () => {
  test('quotes the owner and never shows prices, limit numbers or internal names', async ({ page }) => {
    await page.goto('/work/this-site');
    await expect(page.locator('main blockquote')).toContainText('This is what I can build, especially with AI.');
    const text = (await page.locator('main').innerText()).toLowerCase();
    for (const banned of ['₱', 'us$', 'usd', 'assistant:enabled', 'inquiry:enabled', '400 a day', '30 a day', '10 per', '3 an hour', 'per hour']) {
      expect(text, banned).not.toContain(banned);
    }
  });

  test('"Ask the assistant" opens the assistant in place and returns focus', async ({ page }) => {
    await page.goto('/work/this-site');
    const button = page.getByRole('main').getByRole('button', { name: 'Ask the assistant' });
    await button.click();
    await expect(page.getByRole('dialog', { name: 'Ask about my work' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  });

  test('the question trace names every step and its parts in text', async ({ page }) => {
    await page.goto('/work/this-site');
    const steps = page.getByRole('region', { name: 'Following one question through the assistant' }).locator('[data-trace-step]');
    await expect(steps).toHaveCount(6);
    for (const step of await steps.all()) {
      await expect(step.getByRole('heading', { level: 3 })).toBeVisible();
      await expect(step.getByRole('list', { name: 'Parts involved' }).getByRole('listitem').first()).toBeVisible();
    }
  });

  test('the step in the middle of the screen is the active one, even after a jump', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The drawing is shown from large screens up.');
    await page.goto('/work/this-site');
    const last = page.locator('[data-trace-step]').last();
    await last.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(last).toHaveAttribute('data-active', 'true');
    await expect(page.locator('[data-trace-drawing] [data-part="page"]')).toHaveAttribute('data-on', 'true');
    await expect(page.locator('[data-trace-drawing] [data-part="model"]')).toHaveAttribute('data-on', 'false');
  });

  test('the trace fits a phone without sideways scrolling', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Phone width.');
    await page.goto('/work/this-site');
    await page.getByRole('heading', { name: 'Following one question through the assistant' }).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('claims only what the code does', async ({ page }) => {
    await page.goto('/work/this-site');
    const text = await page.locator('body').innerText();
    for (const overstated of [
      'never knows more or less',
      'only if the first is overloaded,',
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
    expect(text).toContain('overloaded or returns no answer');
  });
});

test.describe('Case studies: interactive pieces', () => {
  test('the Rowszein case study opens with the guided tour', async ({ page }) => {
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    await expect(tour).toBeVisible();
    await expect(tour.getByText(`01 / ${String(steps.length).padStart(2, '0')}`)).toBeVisible();
    await tour.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(tour.getByText(`02 / ${String(steps.length).padStart(2, '0')}`)).toBeVisible();
  });

  test('the Thread & Form case study opens with the full-length preview', async ({ page }) => {
    await page.goto(`${featuredWebsite.caseStudy}#preview`);
    await waitForFullPage(viewerSlider(page));
  });

  test('the hero’s tour and preview links go to the case studies', async ({ page }) => {
    await page.goto('/');
    const caption = page.locator('#main-content section').first().locator('[aria-live="polite"]').getByRole('link');
    await expect(caption).toHaveAttribute('href', `${featuredSoftware.caseStudy}#tour`);
    await page.getByRole('radio', { name: new RegExp(featuredWebsite.title) }).click();
    await expect(caption).toHaveAttribute('href', `${featuredWebsite.caseStudy}#preview`);
  });

  test('each case study names its interactive piece before showing it, in reading and focus order', async ({ page }) => {
    for (const [project, id] of [[featuredSoftware, 'tour'], [featuredWebsite, 'preview']] as const) {
      await page.goto(`${project.caseStudy}#${id}`);
      const order = await page.locator(`#${id}`).evaluate((section) => {
        const title = section.querySelector('h2')!;
        const work = section.querySelector('[aria-label^="Guided tour of"], [aria-label^="Full-page preview of"]')!;
        return title.compareDocumentPosition(work) & Node.DOCUMENT_POSITION_FOLLOWING ? 'title first' : 'work first';
      });
      expect(order, id).toBe('title first');
    }
  });

  test('the piece comes right after the page header', async ({ page }) => {
    for (const [project, id] of [[featuredSoftware, 'tour'], [featuredWebsite, 'preview']] as const) {
      await page.goto(project.caseStudy!);
      const previous = await page.locator(`#${id}`).evaluate((section) => section.previousElementSibling?.tagName);
      expect(previous, id).toBe('HEADER');
    }
  });

  test('the tour fits on common laptop screens without scrolling to reach its controls', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Laptop and desktop heights.');
    for (const [width, height] of [[1024, 768], [1280, 720], [1280, 800], [1366, 768], [1440, 900], [1536, 864], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto(`${featuredSoftware.caseStudy}#tour`);
      await expect(tourOf(page)).toBeVisible();
      const stageWidth = await page.locator('[aria-label^="Guided tour of"] [tabindex="0"]').evaluate((el) => el.getBoundingClientRect().width);
      expect(stageWidth, `tour screen width at ${width}x${height}`).toBeGreaterThan(600);
      const tourOverflow = await page.evaluate(() => {
        const header = document.querySelector('header')!.getBoundingClientRect().height;
        const tour = document.querySelector('[aria-label^="Guided tour of"]')!;
        const nav = tour.querySelector('nav')!;
        return nav.getBoundingClientRect().bottom - tour.getBoundingClientRect().top - (innerHeight - header);
      });
      expect(tourOverflow, `tour controls at ${width}x${height}`).toBeLessThanOrEqual(0);
    }
  });
});

test.describe('Rowszein’s Delight: the guided tour', () => {
  test('moves through steps with buttons and the keyboard', async ({ page }) => {
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    const caption = tour.getByRole('heading', { level: 4 });

    await expect(caption).toHaveText(steps[0].title);
    await expect(tour.getByRole('button', { name: 'Previous' })).toBeDisabled();
    // The step that follows is named beside the counter, not inside the button.
    await expect(tour.getByText(`Up next: ${steps[1].title}`)).toBeVisible();
    const next = tour.getByRole('button', { name: 'Next', exact: true });
    const height = (await next.boundingBox())!.height;
    expect(height).toBeLessThanOrEqual(48);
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
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    await tour.getByRole('button', { name: 'Next' }).click();
    await tour.getByRole('button', { name: 'Next' }).click();
    const positions = await tour.locator('[data-pos]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pos')));
    const steps = featuredSoftware.walkthrough!.length;
    expect(positions).toEqual(['before', 'before', 'current', ...Array<string>(steps - 3).fill('after')]);
  });

  test('shows one step at a time, with progress segments that jump and a note that opens', async ({ page }) => {
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    // Only the current step's title is on screen: no list of every step.
    for (const later of steps.slice(2)) await expect(tour.getByText(later.title, { exact: true })).toHaveCount(0);
    await expect(tour.getByText(`01 / ${String(steps.length).padStart(2, '0')}`)).toBeVisible();
    const segment = tour.getByRole('button', { name: `Go to step 4: ${steps[3].title}` });
    await segment.click();
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[3].title);
    await expect(segment).toHaveAttribute('aria-current', 'step');
    await tour.getByText('How it works').click();
    await expect(tour.getByText(steps[3].detail)).toBeVisible();
  });

  test('the last step offers to start again', async ({ page }) => {
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    await tour.getByRole('button', { name: `Go to step ${steps.length}: ${steps.at(-1)!.title}` }).click();
    await tour.getByRole('button', { name: 'Start again' }).click();
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[0].title);
  });

  test('swipes between steps on touch screens', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Swipe is a touch interaction.');
    await page.goto(`${featuredSoftware.caseStudy}#tour`);
    const tour = tourOf(page);
    const stage = tour.locator('[tabindex="0"]');
    const box = (await stage.boundingBox())!;
    const y = box.y + box.height / 2;
    await stage.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: box.x + box.width * 0.8, clientY: y });
    await stage.dispatchEvent('pointerup', { pointerType: 'touch', clientX: box.x + box.width * 0.2, clientY: y });
    await expect(tour.getByRole('heading', { level: 4 })).toHaveText(steps[1].title);
  });
});

test.describe('Thread & Form: the full-length preview', () => {
  test('responds to the keyboard', async ({ page }) => {
    await page.goto(`${featuredWebsite.caseStudy}#preview`);
    const slider = viewerSlider(page);
    await slider.scrollIntoViewIfNeeded();
    await waitForFullPage(slider);

    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Bottom of the page');
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Top of the page');
  });

  test('can be dragged with a mouse without selecting text', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Mouse drag is a desktop interaction.');
    await page.goto(`${featuredWebsite.caseStudy}#preview`);
    const slider = viewerSlider(page);
    await slider.scrollIntoViewIfNeeded();
    await waitForFullPage(slider);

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
      if (url.includes(`/work/${featuredWebsite.slug}/`)) requested.push(url);
    });
    await page.goto(`${featuredWebsite.caseStudy}#preview`);
    const slider = viewerSlider(page);
    await slider.scrollIntoViewIfNeeded();
    await waitForFullPage(slider);

    const pressed = page
      .locator('#preview')
      .getByRole('button', { name: isMobile ? 'Phone' : 'Desktop', exact: true });
    await expect(pressed).toHaveAttribute('aria-pressed', 'true');
    expect(requested.some((url) => url.includes(isMobile ? 'desktop-full' : 'phone-full'))).toBe(false);
  });

  test('auto-scroll is hidden when the visitor prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${featuredWebsite.caseStudy}#preview`);
    await expect(page.getByRole('button', { name: 'Auto-scroll' })).toBeHidden();
  });
});
