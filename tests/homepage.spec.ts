import { expect, test } from '@playwright/test';
import { caseStudies, featuredSoftware, featuredWebsite, projects } from '../src/data/projects';
import { services } from '../src/data/services';
import { site } from '../src/data/site';
import { phases, terms } from '../src/data/terms';
import { closingPalette } from '../src/lib/scroll-index/lines';

const others = projects.filter((project) => !project.caseStudy);
const term = (id: (typeof terms)[number]['id']) => terms.find((t) => t.id === id)!;

type Rgb = [number, number, number];

/** Reads a computed colour (rgb() or color(srgb)) as 0–255 channels. */
const channels = (color: string): Rgb => {
  const values = color.match(/[\d.]+/g)!.map(Number);
  return (color.startsWith('color(') ? values.slice(0, 3).map((v) => v * 255) : values.slice(0, 3)) as Rgb;
};

const luminance = (color: string) => {
  const [r, g, b] = channels(color).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test.describe('Identity and SEO', () => {
  test('uses the full name and professional email everywhere', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(`${site.name}, full-stack software engineer`);
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: site.name })).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /full-stack software engineer/);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', site.name);

    const mailtos = await page.locator('a[href^="mailto:"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(mailtos.length).toBeGreaterThanOrEqual(2);
    for (const href of mailtos) expect(href).toMatch(new RegExp(`^mailto:${site.email}`));
    await expect(page.getByRole('link', { name: site.email })).toBeVisible();

    const html = await page.content();
    expect(html).not.toContain('jamessdemesa@gmail.com');
    expect(html).not.toMatch(/James De Mesa(?!\w)/);
  });

  test('has canonical URL, social image and accurate structured data', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site.url);

    const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content');
    const ogResponse = await request.get(new URL(ogImage!).pathname + new URL(ogImage!).search);
    expect(ogResponse.ok()).toBe(true);
    expect(ogResponse.headers()['content-type']).toContain('image/png');

    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const graph = blocks.flatMap((b) => b['@graph'] ?? []);
    const person = graph.find((node) => node['@type'] === 'Person');
    expect(person.name).toBe(site.name);
    expect(person.email).toBe(`mailto:${site.email}`);
    expect(person.jobTitle).toMatch(/software engineer/i);
    expect(person.makesOffer.length).toBeGreaterThan(0);
    // Prices are discussed per project, never published.
    // ("Fixed price" in the answers names the approach, not an amount.)
    expect(JSON.stringify(blocks)).not.toMatch(/"price|priceSpecification|\$\s?\d|₱\s?\d|USD/i);
    expect(person.makesOffer).toHaveLength(services.length);
    const profile = graph.find((node) => node['@type'] === 'ProfilePage');
    expect(profile.mainEntity['@id']).toBe(person['@id']);
    const list = graph.find((node) => node['@type'] === 'ItemList');
    expect(list.itemListElement).toHaveLength(projects.length);
  });

  // Search and answer engines read who James is from this, so it carries what his CV says, as approved.
  test('the person carries his place, schooling, credentials and languages, and nothing private', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Lucena City, Philippines/);
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const graph = blocks.flatMap((b) => b['@graph'] ?? []);
    const person = graph.find((node) => node['@type'] === 'Person');
    expect(person.address).toMatchObject({ addressLocality: 'Lucena City', addressCountry: 'PH' });
    expect(person.alumniOf.map((school: { name: string }) => school.name)).toEqual([
      'Dalubhasaan ng Lungsod ng Lucena',
      'AMA Computer College, Lucena Campus',
    ]);
    const credentials = person.hasCredential.map((c: { name: string }) => c.name);
    expect(credentials).toContain('Bachelor of Science in Information Technology');
    expect(credentials).toContain('Ethical Hacker');
    expect(person.award).toContain('Excellence in Capstone Research (2026), for QuickAid');
    expect(person.knowsLanguage).toEqual(['English', 'Filipino']);
    expect(person.knowsAbout).toContain('Workflow automation with n8n');
    expect(JSON.stringify(blocks)).not.toMatch(/\+63|993|4301|CARE MBA|PICTO/i);
  });

  test('the working terms are there as questions with answers, for answer engines', async ({ page }) => {
    await page.goto('/');
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const faq = blocks.flatMap((b) => b['@graph'] ?? []).find((node) => node['@type'] === 'FAQPage');
    expect(faq.mainEntity).toHaveLength(terms.length);
    for (const [i, term] of terms.entries()) {
      expect(faq.mainEntity[i].name).toMatch(/\?$/);
      expect(faq.mainEntity[i].acceptedAnswer.text).toBe(term.body);
    }
  });

  // Bing flags descriptions outside 25–160 characters; search results cut them off past about 160.
  test('every page’s description fits a search result', async ({ page }) => {
    for (const url of ['/', ...caseStudies.map((p) => p.caseStudy!)]) {
      await page.goto(url);
      const description = (await page.locator('meta[name="description"]').getAttribute('content'))!;
      expect(description.length, `${url}: ${description}`).toBeGreaterThanOrEqual(50);
      expect(description.length, `${url}: ${description}`).toBeLessThanOrEqual(160);
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
    }
  });

  // Bing counts an empty alt as missing, so the slab's turned-away face keeps its text and is
  // hidden from screen readers instead, which then still read each picture once.
  test('every image says what it shows, and the turned-away face is hidden, not blank', async ({ page }) => {
    for (const url of ['/', '/work/rowszeins-delight']) {
      await page.goto(url);
      const blank = await page.locator('img:not([alt]), img[alt=""]').evaluateAll((imgs) =>
        imgs.filter((img) => !img.closest('[aria-hidden="true"]')).map((img) => img.getAttribute('src')),
      );
      expect(blank, url).toEqual([]);
      const away = page.locator('[data-slab] [data-face]:not([data-visible])').first();
      await expect(away).toHaveAttribute('aria-hidden', 'true');
      await expect(away.locator('img')).not.toHaveAttribute('alt', '');
    }
  });

  // IndexNow (Bing and others) checks the key in a ping against a file of that name at the site's root.
  test('serves its IndexNow key at the root', async ({ request }) => {
    const { readdirSync } = await import('node:fs');
    const keys = readdirSync('public').filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
    expect(keys).toHaveLength(1);
    const response = await request.get(`/${keys[0]}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toBe(keys[0].replace('.txt', ''));
  });

  test('llms.txt points to the full text', async ({ request }) => {
    expect(await (await request.get('/llms.txt')).text()).toContain(`${site.url}/llms-full.txt`);
  });

  test('working terms never state an amount', () => {
    expect(terms.map((t) => t.id)).toEqual(['approach', 'timeline', 'timezones', 'after-launch', 'payment']);
    // The approach to pricing is described; no figure in any currency ever is.
    for (const term of terms) expect(term.body).not.toMatch(/\$|₱|USD|PHP|\d[\d,]*\s*(dollars|pesos)/i);
  });

  test('sitemap lists only routes that exist', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    // The homepage and one entry per case study (checked in detail in case-studies.spec.ts).
    expect(sitemap.match(/<loc>/g)).toHaveLength(1 + caseStudies.length);
    expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:');
  });
});

test.describe('Homepage structure', () => {
  test('the index comes first, then services, process, about and contact, each with its own heading', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('#main-content > div > section').evaluateAll((els) => els.map((el) => el.id));
    expect(ids).toEqual(['index', 'services', 'process', 'closing']);
    for (const id of ['services', 'process', 'about', 'contact']) {
      await expect(page.locator(`#${id} h2`).first(), `#${id} heading`).toBeVisible();
    }
    // About opens the closing section; its heading comes before the contact heading.
    await expect(page.locator('#closing #about')).toHaveCount(1);
    await expect(page.locator('#closing #contact'), 'Contact is its own anchor, so links land on it').toHaveCount(1);
    const order = await page.evaluate(() =>
      ['index', 'services', 'process', 'about-title', 'contact-title'].map((id) => document.getElementById(id)!.getBoundingClientRect().top),
    );
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  test('no drawing-sheet chrome is left on the homepage', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/Sheet 0\d/i)).toHaveCount(0);
    await expect(page.locator('#main-content [data-sheet-tone] > header')).toHaveCount(0);
    await expect(page.locator('#work, #top, #featured')).toHaveCount(0);
  });

  test('the structured data lists every project', async ({ page }) => {
    await page.goto('/');
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const graph = blocks.flatMap((b) => b['@graph'] ?? []);
    expect(graph.some((node) => node['@type'] === 'ProfilePage')).toBe(true);
    const list = graph.find((node) => node['@type'] === 'ItemList');
    expect(list.itemListElement).toHaveLength(projects.length);
  });

  test('the steps show the payments where they fall, without prices', async ({ page }) => {
    await page.goto('/');
    const steps = page.locator('#process').getByRole('list', { name: 'How a project runs' }).getByRole('listitem');
    await expect(steps).toHaveCount(5);
    await expect(steps.nth(1)).toContainText('50% to start');
    await expect(steps.nth(3)).toContainText('50% at launch');
    await expect(page.locator('#process')).not.toContainText(/₱|US\$|USD/);
  });

  test('the phases read top to bottom, one line each, without sideways scrolling', async ({ page }) => {
    await page.goto('/');
    const phases = page.locator('#process').getByRole('list', { name: 'How a project runs' }).getByRole('listitem');
    const first = (await phases.first().boundingBox())!;
    const second = (await phases.nth(1).boundingBox())!;
    expect(second.y).toBeGreaterThan(first.y + first.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('loads privacy-friendly visitor analytics', async ({ page }) => {
    await page.goto('/');
    // Locally the script is /_vercel/insights/script.js; on Vercel it is served from a randomised path.
    await expect(page.locator('script[src$="/script.js"]:not([src*="/_next/"])')).toHaveCount(1);
  });

  test('has no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('services are four lines, each saying what it covers and linking its two examples', async ({ page }) => {
    await page.goto('/');
    const lines = page.locator('#services [data-line]');
    await expect(lines).toHaveCount(services.length);
    for (const [index, service] of services.entries()) {
      const line = lines.nth(index);
      await expect(line.getByRole('heading', { level: 3 })).toHaveText(service.name);
      await expect(line).toContainText(service.description);
      await expect(line).toContainText('Covers');
      await expect(line.getByRole('link')).toHaveCount(2);
    }
  });

  test('process shows the five steps and three answered questions', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#process');
    const titles = await section.getByRole('list', { name: 'How a project runs' }).locator('[data-phase-title]').allTextContents();
    expect(titles).toEqual(phases.map((phase) => phase.title));

    const questions = section.locator('[data-faq]').getByRole('heading', { level: 3 });
    await expect(questions).toHaveCount(3);
    const answers = [
      [/how long/i, term('timeline').body],
      [/time zones/i, term('timezones').body],
      [/after launch/i, term('after-launch').body],
    ] as const;
    for (const [index, [question, answer]] of answers.entries()) {
      await expect(questions.nth(index)).toHaveText(question);
      await expect(section.locator('[data-answer]').nth(index)).toHaveText(answer);
    }
    await expect(section.locator('a[href*="/process"]')).toHaveCount(0);
  });

  test('the closing section holds the about text and the contact form', async ({ page }) => {
    await page.goto('/');
    const about = page.locator('#closing #about');
    await expect(about.getByText('I like building software that’s actually useful to someone.', { exact: false })).toBeVisible();
    await expect(about.getByText(site.availability)).toBeVisible();

    const first = page.locator('#contact').getByRole('group', { name: 'What do you need?' }).getByRole('button').first();
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Start a project' })).toBeVisible();
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`the closing section is dark and reads clearly in ${scheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await page.locator('#about-title').evaluate((el) => {
        const r = el.getBoundingClientRect();
        scrollBy({ top: r.top + r.height / 2 - innerHeight * (matchMedia('(max-width: 819.98px)').matches ? 0.62 : 0.5), behavior: 'instant' });
      });
      await expect(page.locator('#about')).toHaveAttribute('data-active', '');
      await expect(page.locator('main')).toHaveCSS('background-color', `rgb(${[1, 3, 5].map((i) => parseInt(closingPalette.bg.slice(i, i + 2), 16)).join(', ')})`);
      const colours = await page.evaluate(() => {
        const contact = document.getElementById('closing')!;
        // The line names fill through a layer of their own; their colours are checked with the palettes.
        const texts = [
          contact.querySelector('[data-section-label]')!,
          ...contact.querySelectorAll('[data-line-details] > p'),
          contact.querySelector('footer p:last-child')!,
        ];
        return {
          ground: getComputedStyle(document.getElementById('main-content')!).backgroundColor,
          texts: texts.map((el) => getComputedStyle(el).color),
        };
      });
      expect(luminance(colours.ground)).toBeLessThan(0.1);
      expect(colours.texts.length).toBeGreaterThanOrEqual(6);
      for (const [index, text] of colours.texts.entries()) {
        expect(contrast(text, colours.ground), `text ${index}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test('section headings and labels pass contrast on the site background in both themes', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      const pairs = await page.evaluate(() =>
        ['services', 'process'].flatMap((id) => {
          const section = document.getElementById(id)!;
          const bg = getComputedStyle(document.getElementById('main-content')!).backgroundColor;
          return [section.querySelector('h2')!, section.querySelector('[data-section-label]')!].map((el) => [getComputedStyle(el).color, bg]);
        }),
      );
      for (const [fg, bg] of pairs) expect(contrast(fg, bg), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });
});

test.describe('Section headings', () => {
  test('never break inside a word, from 320px up', async ({ page, isMobile }) => {
    const widths = isMobile ? [320, 390] : [768, 1024, 1280, 1440];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const broken = await page.evaluate(() =>
        [...document.querySelectorAll('#services h2, #process h2, #closing h2')].flatMap((h) => {
          const text = h.firstChild as Text;
          const words: string[] = [];
          let at = 0;
          for (const word of text.data.split(' ')) {
            const range = document.createRange();
            range.setStart(text, at);
            range.setEnd(text, at + word.length);
            const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
            if (lines.size > 1) words.push(word);
            at += word.length + 1;
          }
          return words;
        }),
      );
      expect(broken, `at ${width}px`).toEqual([]);
    }
  });
});

test.describe('Links shared before the index', () => {
  for (const hash of ['work', 'featured']) {
    test(`/#${hash} lands on the index`, async ({ page }) => {
      await page.goto(`/#${hash}`);
      await expect(page).toHaveURL(/\/#index$/);
      await expect(page.locator('#index')).toBeInViewport();
    });
  }

  test('the old featured project anchors go to their case studies', async ({ page }) => {
    await page.goto(`/#${featuredSoftware.slug}`);
    await expect(page).toHaveURL(new RegExp(`${featuredSoftware.caseStudy}#tour$`));
    await page.goto(`/#${featuredWebsite.slug}`);
    await expect(page).toHaveURL(new RegExp(`${featuredWebsite.caseStudy}#preview$`));
  });
});

test.describe('Contact', () => {
  test('the email address can be copied and stays a visible mail link', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are Chromium-only in Playwright.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', { name: site.email })).toHaveAttribute('href', new RegExp(`^mailto:${site.email}`));
    await contact.getByRole('button', { name: 'Copy address' }).click();
    await expect(contact.getByRole('button', { name: 'Address copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
  });
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('projects, services and contact stay crawlable', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const index = page.locator('#index');
    for (const project of caseStudies) await expect(index.locator(`a[href="${project.caseStudy}"]`)).toHaveCount(1);
    for (const project of others) await expect(index.locator(`a[href="/#work-${project.slug}"]`)).toHaveCount(1);
    for (const service of services) await expect(page.locator('#services').getByText(service.description)).toBeVisible();
    for (const phase of phases) await expect(page.locator('#process').getByText(phase.title, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'About me' })).toBeVisible();
    const about = page.locator('#about');
    await expect(about.getByText('I like building software that’s actually useful to someone.', { exact: false })).toBeVisible();
    await expect(about.getByText(site.availability)).toBeVisible();
    await expect(page.getByRole('link', { name: site.email })).toBeVisible();
  });
});

test.describe('Outline', () => {
  test('the homepage outline never skips a heading level', async ({ page }) => {
    await page.goto('/');
    const levels = await page.locator('main h1, main h2, main h3, main h4, footer h2').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
  });
});
