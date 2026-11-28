# The drawing set: whole-site redesign, with search built in

Date: 2026-11-28. Status: reviewed by a builder check, with the owner's answers included; awaiting the owner's approval.

## Why

The owner wants the whole portfolio, not only the hero, to feel like their own: as distinctive as the 3D, animated portfolios they see on LinkedIn, while still showing clearly what they build and who they are. The one thing a visitor should remember is "that I can build something beautiful and fascinating, and something to be remembered". The new hero, the exploded stack (PR #8, `docs/superpowers/specs/2026-11-26-exploded-stack-design.md`), sets the language; the rest of the site should look designed with it.

The owner also asked to improve SEO, AEO (answer engines) and GEO (generative engines). An audit on 2026-11-28 found the technical base already strong (open robots.txt including AI crawlers, a sitemap, `/llms.txt`, Person/WebSite/ProfilePage/ItemList and per-case-study Article/Breadcrumb structured data, canonical URLs, per-page titles). The gap is content: five pages, all about James and his projects, and nothing that answers what a client searches or asks. A redesign changes the page structure anyway, so the search work is part of this design, not a separate pass.

## The idea

The site is a **drawing set**. Every section and page is a numbered drawing sheet in the language the hero already uses: a faint grid, corner registration marks, dimension lines, mono spec labels, and a **title strip** along the top of each sheet (sheet number, title, a short meta note such as "4 CASE STUDIES" or "PH · UTC+8").

On the homepage the sheets **stack as you scroll**: each sheet slides up over the last, and the title strips of the sheets already passed stay stacked at the top of the screen as an index. Clicking a strip takes you back to that sheet with a **plain smooth scroll** whose duration follows the distance (450–800 ms), while the clicked strip stays lit (the "handle") and a small counter in the corner ticks through the sheets passed (SHEET 05 → 04 → 03 → 02), then fades. The owner tried three alternatives in working sketches (peel back, explode-and-pick, tilt-with-speed) and chose this one as the smoothest.

Sketches the owner reacted to: `.superpowers/brainstorm/1394-1795842519/content/site-mix.html` (the stacking set) and `site-unstack-2.html` ("Handle & counter" mode).

## Goals

- One visual system across every page: the drawing set.
- The homepage as five stacking sheets with the strip index and the handle-and-counter return.
- New pages that answer clients' real questions, written so search engines and AI assistants can find, understand and quote them.
- Keep the site fast, accessible and honest.

## Non-goals

- No new colour palette or typeface family for body text: the tokens in `src/app/globals.css` and Archivo stay. A monospace face is added for strip and spec labels.
- No CMS and no blog in this project. (A writing section can be considered later.)
- No WebGL, and no animation or scroll library.
- No prices anywhere: pages, structured data, `/llms.txt` or the assistant (an existing owner rule).
- No thin pages: projects without a case study do not get pages of their own.

## Anti-goals

- Stacking that hides content, or makes long reading harder.
- Scroll-jacking: the page never takes over the visitor's scroll.
- Motion everywhere. The interactive moments are few and deliberate (listed under Motion).
- Copy written for robots: every page must read well to a person first.
- Any claim the projects, code or terms cannot back (no client work claimed; demo data labelled; figures only from `src/data/terms.ts` and the case studies).

## Constraints

- **Builds on PR #8.** The exploded-stack hero merges first (after its Safari check); this work branches from `main` once it has.
- **Honesty.** Service pages, FAQ answers and the about page are written from what the site already states (`services.ts`, `terms.ts`, `projects.ts`, case studies, About) and the owner's confirmed terms. Nothing invented: no testimonials, metrics or client names.
- **Accessibility.** WCAG 2.2 AA; the strip index is a real list of links (keyboard and screen readers); focus moves to the target sheet after a strip click; touch targets ≥ 44 px; reduced motion respected everywhere.
- **Performance.** LCP < 2.5 s, CLS < 0.1, INP < 200 ms; no layout shift from stacking; JavaScript added by the stacking and index stays small (target under 10 KB); fonts with `font-display: swap`.
- **Existing behaviour.** The hero (exploded stack), the "Ask about my work" assistant, the project form, the phone demo, the guided tour and the Thread & Form full-length preview keep working; every existing test keeps passing or is updated without weakening what it checks.
- **Machine.** Low RAM: one production server (port 3001) and one browser at a time when verifying.

## Approaches

- **Phased, inside the current Next.js site (chosen).** Each phase is its own pull request the owner previews and merges, so the live site improves step by step and nothing sits unmerged for weeks.
- **A rewrite on a long-lived branch, swapped in at the end.** Rejected: weeks without anything live, a large risky merge, and the existing tests and features would have to be rebuilt at once.
- **An animation library (GSAP ScrollTrigger, Lenis smooth scrolling).** Rejected: the stacking works with native `position: sticky`, and a smooth-scroll library takes over the visitor's scroll (an anti-goal) and adds weight. A few lines of script drive the index, handle and counter.

## Design

### The sheet system (shared components)

- **Sheet:** a panel with the faint grid, registration marks at two corners, and a title strip. Variants: stacking (homepage) and static (every other page).
- **Title strip:** sheet number, title, meta note, in the monospace face. On the homepage it is also the link target for the index.
- **Dimension line:** a labelled line between two marks (for timelines, counts, the process).
- **Spec table:** mono labels in the signal colour beside plain values (services, project facts, "Built with").
- **Project sheet:** a project shown as a tilted (isometric) sheet that lifts on hover and opens its case study; the three-degree pointer tilt from the hero may be reused.
- **Themes follow the site's light/dark setting, as today.** *(My call after the builder check.)*
  - In dark mode the sheets are dark and the closing contact sheet is light, as in the sketch.
  - In light mode the sheets are light on a slightly darker ground, so the hero's light-mode look doesn't change, and the contact sheet turns dark.
  - Every text, mark and strip pair passes AA contrast in both themes.

### The homepage: five stacking sheets

1. **Sheet 01 · Hero:** the exploded stack from PR #8, unchanged in behaviour.
2. **Sheet 02 · Work:** the four case studies as project sheets, then the other projects as a compact list, linking to `/work`. **Decided by the owner:** the Rowszein guided tour and the Thread & Form full-length preview move from the homepage to their case study pages, where they are the deep version. The homepage stays a showcase that fits the stacking, both keep working, and the hero's "Take the guided tour" link goes straight to the tour.
3. **Sheet 03 · Services:** the four services as a spec table, each row opening its service page. (The services stack from the exploded-stack phase 2 can live here later.)
4. **Sheet 04 · Process & FAQ:** the five process steps on a dimension line, then the three most-asked questions with short answers, linking to `/process`.
5. **Sheet 05 · About · Contact:** a short about, the availability line, and "Start a project" (the existing form panel).

**Stacking rules.**
- Each sheet's title strip sticks at `top: n × strip height` (below the site header), so passed strips form the index.
- A sheet taller than the screen scrolls all the way through before the next covers it: its sticky offset is negative by the amount it is taller than the space below the strips (computed from its measured height and kept up to date on resize).
- Phones: thinner strips, and only the last two passed strips stay visible.
- Reduced motion: sheets still stack (it is scrolling, not animation), but shadows don't slide and the return is an instant jump with no counter.
- If `position: sticky` is unavailable, the sheets are ordinary sections.

**Return to a sheet (the owner's choice).**
- Clicking a stacked strip smooth-scrolls to that sheet over 450–800 ms by distance (ease-in-out), with the clicked strip lit for the whole trip.
- A small counter appears in the corner and ticks through each sheet passed, then fades 0.5 s after arrival.
- The URL hash updates, and focus moves to the sheet's heading.
- A new click mid-trip retargets at once.

### New pages (the search work)

Every new page is a static drawing sheet (normal scroll), with a title strip as its title block, a reading width of 60–75 characters, an answer-first structure (each heading a question or a plain claim, followed by a short direct answer, then detail), breadcrumbs, and links to the related pages.

- **`/services`:** the four services, each with a one-paragraph answer and a link.
- **`/services/<service>`** (four pages, slugs from the service names):
  - what is built, for whom, and what problems it solves;
  - typical timeline from `terms.ts` where it gives one (landing page 1–2 weeks, WordPress site 3–5 weeks, business system 6–12 weeks). **Decided by the owner:** where it gives none (APIs and integrations, online stores), the page says the timeline depends on scope and is agreed on the first call;
  - how it works, and what you get at handover;
  - examples from the projects that service lists;
  - a short FAQ specific to that service;
  - "Start a project".
  - No prices; pricing is described only as a fixed price agreed after a short call.
- **`/process`:** the five steps on a dimension line, the terms (start, timelines, time zones, after launch, payment), and a FAQ.
  - Only questions with a backed answer are included, so expect roughly 6–10.
  - A service FAQ has only the questions that are specific to it and backed; it never repeats the process FAQ word for word.
  - The owner reviews all new copy on the pull-request preview before phase 2 merges. *(My call after the builder check.)*
- **`/work`:** every project. Case studies are listed first, then the rest with their provenance line and links. Filters as the current gallery has.
- **`/about`:** a fuller page from the current About copy and "How I work". *(The owner may add personal details later; nothing is invented.)*
- **Case studies** (`/work/<slug>`): restyled as drawing sheets with their existing content. The guided tour moves into the Rowszein case study and the full-length preview into Thread & Form. The case-study stacks from the exploded-stack phase 3 come here.

### Search, answer engines and AI engines

- **Structured data, all connected to the existing Person `@id`:**
  - `Service` (with `provider` and `areaServed`: Philippines and worldwide) on each service page;
  - `FAQPage` on `/process` and each service FAQ;
  - `CollectionPage` + `ItemList` on `/work`;
  - `AboutPage` on `/about`;
  - `BreadcrumbList` everywhere.
- **Metadata:** each new page gets a specific title and description that names the service and, where natural, the Philippines and remote/worldwide work. No keyword stuffing.
- **Sitemap and llms.txt:**
  - The sitemap includes every new route with a real `lastModified`.
  - `/llms.txt` gains the new pages.
  - `/llms-full.txt` holds the full text of the services, process and FAQ, built from the same data as the pages so they never drift.
- **The assistant** answers from the same content, so `site-knowledge` includes the new pages' text.
- **IndexNow** for Bing (used by ChatGPT search): a key file and a ping on deploy of changed URLs. *(Builder's call how; it must not run on preview deploys.)*
- **Owner checklist (things only the owner can do; written into the final PR):**
  - verify the site in Google Search Console and Bing Webmaster Tools and submit the sitemap;
  - link the site from the GitHub profile README and LinkedIn "Featured";
  - keep the name "James Patrick De Mesa" identical everywhere.

### Motion (the complete list)

1. The hero's exploded stack (PR #8).
2. Sheets stacking as you scroll (native, no animation library).
3. Return to a sheet: smooth scroll with the lit handle and the sheet counter.
4. Project sheets lift on hover and open their case study.
5. Small state changes (hover, focus) at `--dur-micro`.

Everything respects `prefers-reduced-motion`, and only `transform` and `opacity` animate.

### Phases (each its own pull request)

0. **Merge PR #8** (the exploded-stack hero) after its Safari check.
1. **The sheet system, the stacking homepage and `/work`.** Shared sheet components, the mono face, the five homepage sheets, the strip index, and the handle and counter. The tour and full-length preview move to their case studies. `/work` ships in this phase, so the projects without case studies never disappear from the site.
   - Until phase 2, Sheet 03's service rows and Sheet 04's FAQ are plain content, not links, so nothing points at a page that doesn't exist yet. *(My call after the builder check.)*
2. **The new pages.** `/services` and its four pages, `/process` with the FAQ, and `/about`, each with structured data, metadata and sitemap entries, plus `/llms.txt`, `/llms-full.txt` and the assistant's knowledge. Sheet 03's rows and Sheet 04's FAQ then link to them. The owner reviews the copy on the preview before merging.
3. **Case studies as drawing sheets, and the remaining stacks.** This phase picks up the open parts of the exploded-stack spec. *(My call after the builder check.)*
   - First, the hero-specific poses move out of `LayerStack.module.css`.
   - Then the Thread & Form Websites stack in the hero, the services stack on Sheet 03, and each case study's stack.
4. **Search operations.** IndexNow, a final structured-data and metadata pass, and the owner checklist.

## Testing and verification

- **Tests:**
  - unit tests for the sticky-offset maths and the counter;
  - end-to-end tests for the strip index (links, keyboard, focus after a jump, hash), the handle and counter, sheets never hiding content (a tall sheet's last line is reachable before the next covers it), reduced motion, and phones;
  - every new page renders its headings, breadcrumbs and links;
  - structured data on each page parses and references the Person `@id`;
  - the sitemap lists every route;
  - no prices appear anywhere, extending the existing site-knowledge test.
- **Screenshots** at 375, 768, 1280 and 1440+ in Chromium, Firefox and WebKit, light and dark, reviewed against the standards.
- **Performance:** production-build measurements of LCP, CLS and script size before and after each phase, plus a frame-rate check of stacking scroll under 4× CPU throttle.
- **Search:** validate the structured data with Google's Rich Results Test and Schema.org's validator on the preview (owner or builder, by URL). Confirm `/llms.txt` and `/llms-full.txt` match the pages.

## Left to the builder

- Exact strip height, sticky offsets, shadows, grid density and mark sizes.
- Which monospace face (via `next/font`, subset, swap).
- The FAQ's exact questions, as long as each answer is backed by `terms.ts`, `services.ts` or a case study.
- Page copy wording, in the site's existing plain voice.
- How IndexNow is triggered, within the constraint that preview deploys never ping.
