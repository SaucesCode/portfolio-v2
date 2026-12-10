import { FullLengthViewer } from '@/components/FullLengthViewer';
import { ThreadAndFormLiveDemo } from '@/components/live/ThreadAndFormLiveDemo';
import { getCaseStudy } from '@/data/projects';
import { fontSizes, frontPage, palette, patterns, spacing, templateParts, templates } from '@/data/thread-and-form';
import type { CaseContent, CaseMeta } from './types';

const project = getCaseStudy('thread-and-form');
const captures = project.captures!;

export const meta: CaseMeta = {
  copy: {
    title: 'Thread & Form: an editorial WordPress block theme',
    description:
      'Case study: a WordPress block theme for a fictional fashion label, with Site Editor templates, 17 block patterns, shared theme.json design tokens and optional WooCommerce support.',
  },
  entity: {
    '@type': 'CreativeWork',
    genre: 'WordPress block theme',
    keywords: 'WordPress, block theme, Full Site Editing, theme.json, WooCommerce',
  },
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Website',
  lede: 'A WordPress block theme for a fashion label, built so every page reads like an editorial spread and can still be edited in the Site Editor without a page builder.',
  facts: [
    { term: 'What it is', detail: 'A concept build for a fictional fashion label. No client commissioned it.' },
    { term: 'My part', detail: 'Design, theme development and the static demo build' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Requires', detail: 'WordPress 6.6 or later, PHP 7.4 or later' },
  ],
  proof: [
    { figure: '17', label: 'block patterns, each a designed layout an editor can place and change' },
    { figure: '1 file', label: 'of design tokens: the Site Editor’s presets and the theme’s CSS read the same theme.json values' },
    { figure: '0', label: 'page builders: every template is edited in the WordPress Site Editor' },
  ],
  hero: {
    shot: captures.desktop.poster,
    alt: 'The Thread & Form homepage as it first appears, with the headline “A study in deliberate form.” and buttons to explore the collection and read the studio manifesto.',
    badge: 'Sample content for a fictional label',
  },
  chapters: [
    {
      id: 'goals',
      notes: (
        <ul>
          <li>
            Read like a magazine, sell like a shop. A serif display face, wide margins and large photography carry the editorial
            tone, while the collection grid, product cards and bag keep shopping one step away.
          </li>
          <li>
            Editable without a page builder. Every layout is made of core blocks, saved as templates, template parts and patterns. A
            shop owner changes words and images in the Site Editor, not in code.
          </li>
          <li>
            One set of tokens. Colours, fonts, type sizes, spacing and layout widths are defined once in theme.json, so the editor,
            the blocks and the front end all draw from the same values.
          </li>
        </ul>
      ),
      title: 'What the theme had to do',
      body: (
        <ul>
          <li>
            Read like a magazine, sell like a shop: a serif display face, wide margins and large photography, with the
            collection grid, product cards and bag one step away.
          </li>
          <li>Editable without a page builder: every layout is core blocks, saved as templates, template parts and patterns.</li>
          <li>
            One set of tokens: colours, fonts, type sizes, spacing and widths are defined once in theme.json, so the editor,
            the blocks and the front end draw from the same values.
          </li>
        </ul>
      ),
    },
    {
      id: 'front-page',
      notes: (
        <ul>
          {frontPage.map((slice) => (
            <li key={slice.slug}>
              <strong>{slice.name}</strong>, {slice.kind === 'part' ? 'template part' : 'pattern'} <code>{slice.slug}</code>.{' '}
              {slice.description}
            </li>
          ))}
        </ul>
      ),
      title: 'The front page, pulled apart',
      body: (
        <>
          <p>
            The front-page template is nothing but a header, a footer and a stack of block patterns. Each piece can be moved,
            removed or reused on another page from the Site Editor:
          </p>
          <p>{frontPage.map((slice) => slice.name).join(', ')}.</p>
          <p>The press pattern holds placeholder quotes, so it is left out of every preview here.</p>
        </>
      ),
    },
    {
      id: 'visual-system',
      notes: (
        <>
          <p>Content is set at 820 px wide and wide blocks at 1440 px.</p>
          <h3>Type sizes</h3>
          <ul>
            {fontSizes.map((size) => (
              <li key={size.slug}>
                {size.slug}: <code>{size.size}</code>
              </li>
            ))}
          </ul>
          <h3>Spacing</h3>
          <ul>
            {spacing.map((step) => (
              <li key={step.slug}>
                {step.slug}: <code>{step.size}</code>
              </li>
            ))}
          </ul>
        </>
      ),
      title: 'The visual system, straight from theme.json',
      body: (
        <>
          <p>
            The Site Editor offers the theme’s tokens as presets, and its CSS reads the same values, so a change made once
            shows up everywhere. Playfair Display sets display text and Plus Jakarta Sans everything else, at fluid sizes.
          </p>
          <ul data-swatches aria-label="Colour tokens">
            {palette.map((colour) => (
              <li key={colour.slug}>
                <span aria-hidden style={{ background: colour.hex }} />
                {colour.hex}
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: 'phone-width',
      notes: (
        <p>
          On a phone the two-column hero stacks, the product grid narrows to one column, the standards band becomes a list and the
          navigation folds into a menu: the same content, set for reading one thing at a time. The layout changes at 1024 and 768
          pixels, and the type sizes are fluid in between, so headings shrink smoothly rather than jumping at an odd width.
        </p>
      ),
      title: 'Same page, phone width',
      face: {
        shot: captures.phone.poster,
        alt: 'The Thread & Form homepage at phone width, with the headline stacked above the photograph.',
        fit: 'contain',
      },
      body: (
        <p>
          On a phone the two-column hero stacks, the product grid narrows to one column and the navigation folds into a menu.
          The front page that is 7,458 pixels tall at desktop width runs to 15,318 at phone width. The layout changes at 1024
          and 768 pixels, and type sizes are fluid in between.
        </p>
      ),
    },
    {
      id: 'built',
      notes: (
        <>
          <h3>Files</h3>
          <p>
            Templates: {templates.join(', ')}. Template parts: {templateParts.join(', ')}. Patterns: {patterns.join(', ')}.
          </p>
          <h3>Theme setup</h3>
          <p>
            functions.php declares support for WooCommerce, the title tag, featured images and editor styles, adds resource hints for
            the font host, and loads the fonts, the theme stylesheet, an optional Tailwind build and one script.
          </p>
          <h3>Search engines and sharing</h3>
          <p>
            A small SEO module writes the page title, canonical URL, description, Open Graph tags and a JSON-LD graph for the store,
            the site, breadcrumbs and journal posts, and preloads the hero image at high priority. If Yoast, Rank Math, All in One
            SEO, SEOPress or The SEO Framework is active, it stays out of the way.
          </p>
          <h3>Setting up a new site</h3>
          <p>
            An admin screen creates the pages the templates expect, such as the collection, story, journal and contact pages, so a
            fresh install matches the demo in one step. It checks the user’s permission and a security nonce first.
          </p>
          <h3>Accessibility</h3>
          <p>
            Icon-only buttons and the navigation have accessible names, the mobile menu button reports whether the menu is open, and
            keyboard focus is shown with a visible outline in the accent colour.
          </p>
        </>
      ),
      title: 'How the theme is built',
      body: (
        <>
          <p>
            {templates.length} templates, {templateParts.length} template parts and {patterns.length} patterns. functions.php
            declares WooCommerce support and loads the fonts, styles and one script.
          </p>
          <p>
            A small SEO module writes titles, canonical URLs, Open Graph tags and JSON-LD, and stays out of the way when a
            major SEO plugin is active. An admin screen creates the pages the templates expect, after checking the user’s
            permission and a nonce.
          </p>
        </>
      ),
    },
    {
      id: 'keep-in-mind',
      notes: (
        <ul>
          <li>Thread & Form is a fictional label. Its products, prices, materials and story are sample content written for the theme.</li>
          <li>The theme’s press pattern contains placeholder quotes, so it is left out of the previews on this site.</li>
          <li>
            The live demo is a static snapshot of a local WordPress install, generated with Puppeteer and published to GitHub Pages.
            Anything that needs a running server, such as WooCommerce checkout or form submission, does not work there.
          </li>
          <li>The theme’s transitions and scroll reveals do not yet check for a reduced-motion preference.</li>
        </ul>
      ),
      title: 'What to keep in mind',
      body: (
        <ul>
          <li>Thread & Form is a fictional label. Its products, prices, materials and story are sample content.</li>
          <li>
            The live demo is a static snapshot of a local WordPress install, so checkout and form submission do not work there.
          </li>
          <li>The theme’s transitions and scroll reveals do not yet check for a reduced-motion preference.</li>
        </ul>
      ),
    },
  ],
  tryIt: [
    {
      id: 'restyle',
      label: 'Restyle the storefront',
      title: 'Try it: restyle the storefront',
      node: (
        <ThreadAndFormLiveDemo>
          <p className="max-w-[44ch] text-lg leading-relaxed">
            Pick a colour preset and a type pairing and the storefront restyles as you choose. The colours are the theme’s own
            tokens; it runs in your browser.
          </p>
        </ThreadAndFormLiveDemo>
      ),
    },
    {
      id: 'preview',
      label: 'The whole front page',
      title: 'The whole front page, top to bottom',
      node: (
        <FullLengthViewer
          title={project.title}
          captures={captures}
          sizes={{ desktop: '(min-width: 1024px) 60vw, (min-width: 768px) 76vw, 80vw', phone: '(min-width: 768px) 260px, 78vw' }}
        />
      ),
    },
  ],
};
