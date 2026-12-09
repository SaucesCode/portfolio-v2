# Drawing set, phase 1: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The whole site gets the drawing-sheet language. The homepage becomes five sheets that stack as you scroll, with a strip index and a "handle and counter" return. The guided tour and full-length preview move to their case studies, and a new `/work` page lists every project.

**Architecture:**
- Shared sheet components (`src/components/sheet/`) draw the grid, marks, title strip, dimension line and spec table.
- On the homepage each sheet is a title-strip link plus a body section. Both are siblings in one "deck" and both are `position: sticky`: the strip at `header + i × strip`, the body just below it. A body taller than the space scrolls fully, then sticks with its bottom at the viewport bottom (`--stick-top` measured by a small hook). Its strip keeps its slot in the index throughout.
- The return scroll, handle and counter are one small client module. No animation or scroll library.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, CSS Modules plus Tailwind utilities (as the codebase mixes them), `next/font`, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-drawing-set-redesign-design.md` (phase 1). It builds on `docs/superpowers/specs/2026-11-26-exploded-stack-design.md` (the hero, PR #8).

## Global Constraints

- No WebGL, and no animation or scroll library. Only `transform` and `opacity` animate. The page never takes over the visitor's scroll.
- The existing colour tokens in `src/app/globals.css` and Archivo stay. One monospace face is added through `next/font` with `display: 'swap'`, for strips and spec labels.
- **Themes follow `prefers-color-scheme`.**
  - Dark mode: dark sheets, and a light closing contact sheet.
  - Light mode: light sheets on a slightly darker ground, and a dark contact sheet. The hero's light-mode look is unchanged.
  - AA contrast for every pair in both themes.
- No prices anywhere. Copy is plain and honest: no testimonials, metrics or client names, and demo data stays labelled.
- WCAG 2.2 AA. Strips are real links. Focus moves to the target sheet's heading after a strip click. Touch targets ≥ 44 px. `prefers-reduced-motion` is respected everywhere.
- **Performance.** LCP < 2.5 s, CLS < 0.1, INP < 200 ms. Stacking causes no layout shift. The JavaScript added by stacking, index and return stays under 10 KB.
- **Return to a sheet.** Smooth scroll lasting 450–800 ms by distance, with ease-in-out. The clicked strip is lit for the whole trip. A corner counter ticks through each sheet passed and fades 0.5 s after arrival. The URL hash updates and focus moves to the sheet. A click mid-trip retargets at once.
- **Phones:** thinner strips, and only the last two passed strips visible.
- **Reduced motion:** sheets still stack, the return is an instant jump, and there is no counter.
- **Existing behaviour keeps working:** the exploded-stack hero, the "Ask about my work" assistant, the project form, PhoneDemo, the guided tour and the Thread & Form full-length preview. Existing tests are moved or updated with the content they cover, never weakened.
- **Low RAM.** Run end-to-end tests only through `bash .superpowers/tmp/serve-test.sh [--no-build] <playwright args>`: one server on 3001, one browser. Never `next dev`, and never ports 5173 or 8000.
- **Next.js 16.** Read the relevant guide in `node_modules/next/dist/docs/` before using any Next API you haven't used in this repo.

## Review Focus

1. **Old links arriving at the new site.** `/#featured`, `/#rowszeins-delight` and `/#thread-and-form` (shared links, the assistant's old answers) must land somewhere sensible: `#work`, the Rowszein `#tour`, and the Thread & Form `#preview`. Test in Task 3.
2. **Opening the homepage at `/#process`.** It lands on that sheet with the strips above it already stacked. Test in Task 4.
3. **Shift+Tab back into a covered sheet.** The focused element must not stay hidden under the sheet above it (WCAG 2.4.11), so the page brings its sheet into view. Test in Task 4.
4. **Browser Back after a strip click.** It returns to where the visitor was, because the strip click pushes a history entry. Test in Task 5.
5. **Resizing or rotating while scrolled midway.** Stick offsets are recomputed and a tall sheet's last line stays reachable. Test in Task 6.

---

### Task 1: The sheet components, the mono face and the `/work` page

**Files:**
- Create: `src/components/sheet/Sheet.tsx`, `src/components/sheet/Sheet.module.css`, `src/components/sheet/DimensionLine.tsx`, `src/components/sheet/SpecTable.tsx`
- Create: `src/app/work/page.tsx`
- Modify: `src/app/layout.tsx` (add the mono font variable), `src/app/globals.css` (`--font-mono` in `@theme`; sheet ground tokens for both themes), `src/app/sitemap.ts` (`/work`), `src/components/WorkGallery.tsx` (only as far as it must render inside a static sheet on `/work`)
- Test: `tests/work-page.spec.ts`; move the gallery tests from `tests/homepage.spec.ts` (the `#work` tile, filter and "more experiments" tests) into it.

**Interfaces:**
- Produces:
  - `Sheet({ id, number, title, meta, tone = 'default', children }: { id: string; number: number; title: string; meta?: string; tone?: 'default' | 'inverse'; children: ReactNode }): JSX.Element`. This is the static variant: a `<section id aria-labelledby>` with a title-strip header (not a link) showing `SHEET NN · TITLE · META` in mono, plus the grid and corner marks.
  - `SheetStrip({ number, title, meta, href? }: {...}): JSX.Element`. The strip on its own: a link when `href` is given. Task 4's stacking homepage reuses it.
  - `DimensionLine({ label }: { label: string }): JSX.Element`
  - `SpecTable({ rows }: { rows: { label: string; value: ReactNode; href?: string }[] }): JSX.Element`
  - CSS token `--font-mono`, and the classes `sheetGround` and `sheetSurface` used by later tasks.

- [ ] **Step 1: Write the failing tests** in `tests/work-page.spec.ts`:
  - `the work page lists every project, case studies first`: `goto('/work')`; the h1 reads "Work"; the order of the item headings equals `[...caseStudies, ...projects not in caseStudies]` by title; each case study links to its `caseStudy` path; every other project shows its `provenance` line and its first link.
  - `the work page is a drawing sheet with a title strip`: the sheet section has a strip containing `SHEET 01` and `WORK` in the mono face (`getComputedStyle(strip).fontFamily` contains the mono family name).
  - `the work page has its own metadata and structured data`:
    - title `Work | James Patrick De Mesa`;
    - a canonical `/work`;
    - JSON-LD with a `CollectionPage` whose `mainEntity` is an `ItemList` with one `ListItem` per project, and a `BreadcrumbList` ending in "Work";
    - `/sitemap.xml` contains `/work`.
  - The moved gallery tests (filters, tile ids `#work-<slug>`, more experiments) now run against `/work` with unchanged assertions.

- [ ] **Step 2: Run them to see them fail**

Run: `bash .superpowers/tmp/serve-test.sh tests/work-page.spec.ts`
Expected: FAIL, because `/work` returns 404.

- [ ] **Step 3: Implement the sheet components, the mono face and `src/app/work/page.tsx`**
  - The page metadata uses the existing pattern in `src/lib/case-study.ts`: a title, a description and `alternates.canonical`.
  - The JSON-LD references `${baseUrl}/#person` and `#website`.
  - The gallery (with its filter) sits inside a `Sheet number={1} title="Work" meta={`${projects.length} PROJECTS`}`.
  - Light and dark sheets follow the Global Constraints.

- [ ] **Step 4: Run the tests, then typecheck and lint**

Run: `bash .superpowers/tmp/serve-test.sh tests/work-page.spec.ts tests/homepage.spec.ts`, then `npm run typecheck`, then `npx eslint src tests`
Expected: all pass. The homepage still has its gallery until Task 3, so its remaining tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/sheet src/app/work/page.tsx src/app/layout.tsx src/app/globals.css src/app/sitemap.ts src/components/WorkGallery.tsx tests/work-page.spec.ts tests/homepage.spec.ts
git commit -m "feat: a work page drawn as a sheet, and the sheet components"
```

---

### Task 2: The guided tour and full-length preview move to their case studies

**Files:**
- Modify: `src/app/work/rowszeins-delight/page.tsx` (a `<section id="tour">` with `ApplicationWalkthrough`, near the top), `src/app/work/thread-and-form/page.tsx` (a `<section id="preview">` with `FullLengthViewer`, near the top)
- Modify: `src/components/HeroShowcase.tsx`. The `artifacts.software.href` becomes `${featuredSoftware.caseStudy}#tour`, and `artifacts.web.href` becomes `${featuredWebsite.caseStudy}#preview`.
- Test: `tests/case-studies.spec.ts`; move from `tests/homepage.spec.ts` the tour, full-length viewer and "each featured project is named before its work" tests, plus the tour-width part of the laptop fit test.

**Interfaces:**
- Consumes: `ApplicationWalkthrough` and `FullLengthViewer` exactly as `src/components/FeaturedWork.tsx` uses them (same props).
- Produces: the anchors `/work/rowszeins-delight#tour` and `/work/thread-and-form#preview`, which Task 3 uses for old-link redirects.

- [ ] **Step 1: Write the failing tests** in `tests/case-studies.spec.ts`:
  - `the Rowszein case study opens with the guided tour`: `goto('/work/rowszeins-delight#tour')`; the `[aria-label^="Guided tour of"]` region is visible, and its Next button advances the step counter.
  - `the Thread & Form case study opens with the full-length preview`: `goto('/work/thread-and-form#preview')`; the full-length viewer's slider has `aria-disabled="false"` within 20 s.
  - `the hero's tour and preview links go to the case studies`: on `/`, the caption link has `href="/work/rowszeins-delight#tour"` with Software selected and `href="/work/thread-and-form#preview"` with Websites selected.
  - The moved homepage tests run against the case-study pages with unchanged assertions. That includes the tour fit check: the tour's stage is wider than 600 px and its nav is within the viewport at 1024×768, 1280×720 and 1366×768.

- [ ] **Step 2: Run them to see them fail**

Run: `bash .superpowers/tmp/serve-test.sh tests/case-studies.spec.ts`
Expected: FAIL, because neither `#tour` nor `#preview` exists.

- [ ] **Step 3: Add the sections and update the hero links.** Keep the `WallLabel`'s role as the section's label, or use the page's existing section-title pattern; the tour stays the first thing after the page header.

- [ ] **Step 4: Run the case-study, homepage and live-demo specs**

Run: `bash .superpowers/tmp/serve-test.sh tests/case-studies.spec.ts tests/homepage.spec.ts tests/live-demos.spec.ts`
Expected: all pass. The homepage still shows `FeaturedWork` until Task 3.

- [ ] **Step 5: Commit**

```bash
git add src/app/work/rowszeins-delight/page.tsx src/app/work/thread-and-form/page.tsx src/components/HeroShowcase.tsx tests/case-studies.spec.ts tests/homepage.spec.ts
git commit -m "feat: the guided tour and full-length preview open their case studies"
```

---

### Task 3: The homepage as five drawing sheets (static, before stacking)

**Files:**
- Create: `src/components/home/WorkSheet.tsx`, `src/components/home/ServicesSheet.tsx`, `src/components/home/ProcessSheet.tsx`, `src/components/home/AboutContactSheet.tsx` (each with a `.module.css` where needed)
- Modify: `src/app/page.tsx`. The order becomes Intro (Sheet 01), WorkSheet, ServicesSheet, ProcessSheet, AboutContactSheet. `FeaturedWork`, `WorkGallery`, `Services`, `WorkingTogether`, `About` and `Contact` leave the homepage; delete those that are no longer used anywhere.
- Modify: `src/components/Intro.tsx` ("Explore my work" → `#work`), `src/components/SiteHeader.tsx` (sections Work `#work`, Services `#services`, About `#about`, Contact `#contact`), `src/lib/site-knowledge.ts` (`sectionIds` = `['work', 'services', 'process', 'about', 'contact']`), `src/components/ask/actions.ts` (`open_project` for a project without a case study pushes `/work#work-<slug>`)
- Create: `src/components/home/LegacyHash.tsx`, a client component that on load maps `#featured` → `#work`, `#rowszeins-delight` → `/work/rowszeins-delight#tour` and `#thread-and-form` → `/work/thread-and-form#preview`, using `history.replaceState` or `router.replace`.
- Test: `tests/homepage.spec.ts`, `tests/ask.spec.ts` (the section ids and the assistant action tests)

**Interfaces:**
- Consumes: `Sheet`, `SheetStrip`, `DimensionLine` and `SpecTable` from Task 1; the tour and preview anchors from Task 2.
- Produces:
  - homepage sheet ids `top` (Sheet 01), `work`, `services`, `process`, and `about` (the about part of Sheet 05, whose sheet id is `contact`);
  - a `homeSheets` array exported from `src/components/home/sheets.ts`: `{ id: string; number: number; title: string; meta: string }[]` for sheets 1–5, which Task 4 uses for the strips.

- [ ] **Step 1: Write the failing tests** in `tests/homepage.spec.ts`:
  - `the homepage is five sheets in order`: the strip texts read `SHEET 01 … HERO`, `SHEET 02 … WORK`, `SHEET 03 … SERVICES`, `SHEET 04 … PROCESS & FAQ` and `SHEET 05 … ABOUT · CONTACT`. The sections `#work`, `#services`, `#process`, `#about` and `#contact` exist in that order, and `#featured` doesn't.
  - `Sheet 02 shows the four case studies as project sheets and the rest as a list`: four links whose `href`s equal each `caseStudy`, one per case study, each with its title. Every other project is listed with a link to `/work#work-<slug>`. An "All work" link goes to `/work`.
  - `project sheets lift on hover`: hovering a project sheet changes its computed `transform`; under reduced motion it doesn't.
  - `Sheet 03 lists the four services as a spec table, not yet links`: four rows whose labels and values come from `services` (`src/data/services.ts`), and no `<a>` inside the table.
  - `Sheet 04 shows the five steps and three answered questions`: a dimension line with the five `phases` titles from `src/data/terms.ts`, then exactly three Q&As:
    - how long a project takes → the "How long it takes" term body;
    - working across time zones → that term body;
    - what happens after launch → that term body.

    The answers match the term bodies verbatim, and nothing is a link to `/process`.
  - `Sheet 05 holds the about text and the contact form`: `#about` contains the About paragraph and the availability line from `site.availability`; "Start a project" opens the existing inquiry panel; in dark mode the sheet's surface is light, and in light mode dark (compare the computed background luminance).
  - `old homepage anchors land in their new places`: `/#featured` ends at `/#work`; `/#rowszeins-delight` ends at `/work/rowszeins-delight#tour`; `/#thread-and-form` ends at `/work/thread-and-form#preview`.
  - In `tests/ask.spec.ts`, update the `sectionIds` expectation to the new list. `show_section` with `work` scrolls to `#work`, and `open_project` for a project without a case study navigates to `/work#work-<slug>`.

- [ ] **Step 2: Run them to see them fail**

Run: `bash .superpowers/tmp/serve-test.sh tests/homepage.spec.ts tests/ask.spec.ts`
Expected: FAIL, because there are no strips and `#featured` still exists.

- [ ] **Step 3: Implement the four sheet components and the new homepage.**
  - Every sheet uses `Sheet` for now (static). Task 4 swaps in the stacking variant.
  - Copy comes only from `projects.ts`, `services.ts`, `terms.ts`, `site.ts` and the current About text.
  - `site-knowledge.ts` and the assistant prompt's section list follow the new `sectionIds`.

- [ ] **Step 4: Run the homepage, ask and live-demo specs, plus typecheck and lint**

Run: `bash .superpowers/tmp/serve-test.sh tests/homepage.spec.ts tests/ask.spec.ts tests/live-demos.spec.ts tests/stack.spec.ts`, then `npm run typecheck`, then `npx eslint src tests`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/components src/lib/site-knowledge.ts src/components/ask/actions.ts tests/homepage.spec.ts tests/ask.spec.ts
git commit -m "feat: the homepage drawn as five sheets"
```

---

### Task 4: The sheets stack as you scroll, with the strip index

**Files:**
- Create: `src/components/home/SheetDeck.tsx` (client component), `src/components/home/SheetDeck.module.css`, `src/lib/sheet-stack.ts` (pure maths)
- Modify: `src/app/page.tsx` (the five sheets render inside `SheetDeck`), and the four sheet components plus `Intro` (each body becomes a deck body)
- Test: `tests/sheet-stack.spec.ts` (unit, no server), `tests/sheet-deck.spec.ts` (end to end)

**Interfaces:**
- Consumes: `homeSheets` and `SheetStrip` (Tasks 1 and 3).
- Produces:
  - `stickTop({ index, header, strip, viewport, bodyHeight }: { index: number; header: number; strip: number; viewport: number; bodyHeight: number }): number`. It returns `min(header + (index + 1) * strip, viewport - bodyHeight)`.
  - `stripTop({ index, header, strip }): number`. It returns `header + index * strip`.
  - `SheetDeck({ children }: { children: ReactNode }): JSX.Element`. It renders, per sheet in order, `<SheetStrip href="#<id>">` (`data-sheet-strip=<id>`) followed by the sheet's `<section data-sheet-body=<id>>`, all as siblings of one deck element. It measures the header (`--header`) and each body (`--stick-top` per body) with one `ResizeObserver`, and sets `scroll-margin-top` on each body to its stick top.
  - Task 5 relies on `data-sheet-strip` and `data-sheet-body`.

- [ ] **Step 1: Write the failing tests**

`tests/sheet-stack.spec.ts` (unit):

```ts
import { expect, test } from '@playwright/test';
import { stickTop, stripTop } from '../src/lib/sheet-stack';

test('a body that fits sticks just under its own strip', () => {
  expect(stickTop({ index: 2, header: 64, strip: 30, viewport: 900, bodyHeight: 500 })).toBe(64 + 3 * 30);
});
test('a body taller than the space sticks with its bottom at the viewport bottom', () => {
  expect(stickTop({ index: 2, header: 64, strip: 30, viewport: 900, bodyHeight: 1400 })).toBe(900 - 1400);
});
test('strips stack under the header in order', () => {
  expect([0, 1, 2].map((index) => stripTop({ index, header: 64, strip: 30 }))).toEqual([64, 94, 124]);
});
```

`tests/sheet-deck.spec.ts` (end to end, desktop 1280×800 unless noted):
  - `passed strips stack under the header as an index`: scroll to `#process`. The strips for `top`, `work`, `services` and `process` have `getBoundingClientRect().top` equal to `header + i × strip` (±1 px), in order, and are visible: `elementFromPoint` at each strip's centre lies inside that strip.
  - `a tall sheet scrolls all the way through before the next covers it`: at 375×667, scroll through `#work`. Its last element becomes fully visible (its rect bottom ≤ innerHeight and `elementFromPoint` at its centre is inside it) before the `services` body's top reaches the work body's stick top.
  - `strips are real links`: each strip is a link whose accessible name includes its number and title. Activating it with Enter goes to its sheet. (The plain hash jump is enough here; Task 5 adds the animated return.)
  - `opening the homepage at /#process lands on that sheet with the index built` (Review Focus 2): `goto('/#process')`; the `#process` body sits at its stick top and the three earlier strips are stacked.
  - `Shift+Tab into a covered sheet brings it into view` (Review Focus 3): scroll so `services` covers `work`, focus the first link in `#services`, and press Shift+Tab. The focused element (inside `#work`) is not covered: `elementFromPoint` at its centre is it or inside it.
  - `stacking causes no layout shift`: CLS on load and through a full scroll to the bottom stays under 0.1, measured with the layout-shift `PerformanceObserver`.

- [ ] **Step 2: Run them to see them fail**

Run: `PLAYWRIGHT_BASE_URL=http://localhost:3999 npx playwright test tests/sheet-stack.spec.ts --project="Desktop Chrome" --workers=1`, then `bash .superpowers/tmp/serve-test.sh tests/sheet-deck.spec.ts`
Expected: FAIL. The module is missing, and there are no deck strips.

- [ ] **Step 3: Implement `sheet-stack.ts`, `SheetDeck` and the focus handling.**
  - Strip height comes from a CSS custom property read once per resize, and is smaller on phones.
  - Without JS, bodies fall back to `top: calc(var(--header) + (index + 1) × strip)`.
  - A `focusin` listener on the deck checks whether the focused element is covered (`elementFromPoint`) and, if so, scrolls its sheet body to its stick top with `behavior: 'auto'`.
  - Don't read `offsetTop` for a stuck element: it reports the stuck position. Compute a body's natural offset from the deck's layout, for example from the sum of the preceding siblings' heights.

- [ ] **Step 4: Run the new specs, then the homepage, stack and ask specs, plus typecheck and lint**

Run: `bash .superpowers/tmp/serve-test.sh tests/sheet-deck.spec.ts tests/homepage.spec.ts tests/stack.spec.ts tests/ask.spec.ts`, then `npm run typecheck`, then `npx eslint src tests`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/home src/lib/sheet-stack.ts src/app/page.tsx src/components/Intro.tsx tests/sheet-stack.spec.ts tests/sheet-deck.spec.ts
git commit -m "feat: the homepage sheets stack as you scroll, their strips an index"
```

---

### Task 5: Returning to a sheet: smooth scroll, handle and counter

**Files:**
- Create: `src/components/home/useSheetReturn.ts`, `src/components/home/SheetCounter.tsx`
- Create or modify: `src/lib/sheet-stack.ts` (add `returnDuration`)
- Modify: `src/components/home/SheetDeck.tsx`, `SheetDeck.module.css`
- Test: `tests/sheet-stack.spec.ts`, `tests/sheet-deck.spec.ts`

**Interfaces:**
- Consumes: `data-sheet-strip` and `data-sheet-body`, and each body's stick top (Task 4).
- Produces:
  - `returnDuration(distancePx: number): number`. It clamps between 450 and 800 ms and grows with distance; the builder picks the slope, but `returnDuration(0)` is 450 and `returnDuration(1e6)` is 800.
  - `useSheetReturn(deck: RefObject<HTMLElement>): { travelling: string | null; passing: number }`
  - `SheetCounter({ passing, visible }: { passing: number; visible: boolean }): JSX.Element`, with `aria-hidden`.

- [ ] **Step 1: Write the failing tests**

Unit tests in `tests/sheet-stack.spec.ts`:
- `return duration follows the distance within 450–800 ms`: `returnDuration(0)` = 450; `returnDuration(1e6)` = 800; the function is non-decreasing over [0, 4000].

End-to-end tests in `tests/sheet-deck.spec.ts`:
- `clicking a stacked strip scrolls back with the strip lit and the counter ticking`: from `#contact`, click the `work` strip.
  - While travelling, that strip has `data-handle`, and the counter is visible with the text `SHEET 05`, then later `SHEET 02` (poll the samples).
  - After arrival: `location.hash === '#work'`; the active element is `#work`'s heading; the counter is hidden within 0.5 s + 300 ms.
  - The total travel time, from click to the scroll position settling, is within 450–900 ms.
- `a second click mid-trip retargets at once`: click `work`, then 150 ms later click `top`. It ends at `#top`, and `data-handle` is on the `top` strip only.
- `Back returns to where the visitor was` (Review Focus 4): from `#contact`, click the `services` strip, then `page.goBack()`. The hash is `#contact` again and the contact body is at its stick top.
- `with reduced motion the return is an instant jump with no counter`: emulate `reduce`; click the `work` strip. The scroll position is final within one frame and the counter never becomes visible.

- [ ] **Step 2: Run them to see them fail**

Run: the same unit command, then `bash .superpowers/tmp/serve-test.sh tests/sheet-deck.spec.ts -g "strip|retarget|Back|reduced"`
Expected: FAIL. There is no `data-handle` or counter.

- [ ] **Step 3: Implement the return.**
  - A strip click prevents the default jump, then:
    - pushes `#<id>` with `history.pushState`;
    - animates `scrollTop` with `requestAnimationFrame` and ease-in-out cubic over `returnDuration(distance)`;
    - updates the counter each frame from the deepest body above the current scroll position;
    - on arrival, focuses the sheet heading with `preventScroll` and fades the counter after 500 ms.
  - A new click cancels the running frame and starts from the current position.
  - With reduced motion, the click sets the final position directly and shows no counter.
  - `popstate` scrolls to the hash's sheet, instantly.

- [ ] **Step 4: Run the deck and homepage specs, plus the unit tests**

Run: `bash .superpowers/tmp/serve-test.sh tests/sheet-deck.spec.ts tests/homepage.spec.ts`, plus the unit command
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/home src/lib/sheet-stack.ts tests/sheet-stack.spec.ts tests/sheet-deck.spec.ts
git commit -m "feat: a stacked strip scrolls back to its sheet with the strip lit and a sheet counter"
```

---

### Task 6: Phones, reduced motion, and the full verification

**Files:**
- Modify: `src/components/home/SheetDeck.module.css`, `src/components/home/SheetDeck.tsx` (the phone strip slots), `src/components/sheet/Sheet.module.css`
- Test: `tests/sheet-deck.spec.ts`

- [ ] **Step 1: Write the failing tests** in `tests/sheet-deck.spec.ts`:
  - `on phones only the last two passed strips stay visible` (375×812): scroll to `#contact`. Exactly two strips are visible below the header (`elementFromPoint` hits them), those of `process` and `contact`, and every strip is at least 44 px tall to tap or carries a ≥ 44 px hit area.
  - `resizing while scrolled keeps every sheet reachable` (Review Focus 5): at 1280×800 scroll to `#services`, resize to 375×812 and then 812×375. Each time, scroll through `#work` and assert its last element becomes fully visible before the next body covers it, with no horizontal overflow.
  - `with reduced motion the sheets still stack and nothing animates`: emulate `reduce`; the strips still stack (as in Task 4), and no running animation or transition on deck elements animates `transform`.

- [ ] **Step 2: Run them to see them fail**

Run: `bash .superpowers/tmp/serve-test.sh tests/sheet-deck.spec.ts -g "phones|resizing|reduced motion the sheets"`
Expected: FAIL at least on the phone strips.

- [ ] **Step 3: Implement the phone strip slots, so only the last two passed strips show.**
  - Earlier strips slide under the header, with the slots computed from the current sheet.
  - Thinner strips on phones.
  - Adjust anything the resize test reveals.

- [ ] **Step 4: Run the full suite on a fresh build**

Run: `bash .superpowers/tmp/serve-test.sh`, then `npm run typecheck`, then `npx eslint src tests`
Expected: every test passes.

- [ ] **Step 5: Visual and performance check**
  - **Screenshots** of the homepage (each sheet, plus mid-stack), `/work` and both case studies, at 375, 768, 1280 and 1440, light and dark, in Chromium, Firefox and WebKit. Save them under the plan workspace and review them against the spec and the global standards.
  - **Production build at 1280×800, `main` versus this branch:** LCP and its element (still the hero screenshot), CLS, and total script transfer. The stacking, index and return script adds under 10 KB.
  - **Frame rate** while scrolling through the stack and during one strip return, at Chromium 4× CPU throttle: ≥ 50 fps.

- [ ] **Step 6: Commit**

```bash
git add src/components/home src/components/sheet tests/sheet-deck.spec.ts
git commit -m "feat: the stacking sheets on phones and under reduced motion"
```
