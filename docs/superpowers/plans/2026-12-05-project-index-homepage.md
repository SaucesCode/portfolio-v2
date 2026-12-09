# The project index homepage: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage's hero and stacking sheets with the approved project index (giant names, a CSS 3D slab of real screenshots, a colour per project, a Systems/Websites dial, floating pills), move the live demos into their case studies, and keep every claim on the site true.

**Architecture:** A client `ProjectIndex` island renders server-side as a plain list of links plus the first project's slab face, so content and LCP need no script; hover, focus, keys and the dial change a single `active`/`filter` state, and anime.js (v4, per-function imports) choreographs only `transform`/`opacity`. Floating `SitePills` replace `SiteHeader` on every page. The live demos leave `HeroShowcase` (deleted) for two standalone components mounted on the case studies.

**Tech Stack:** Next.js 16 App Router, React 19.3 (`ViewTransition`), Tailwind 4 + CSS modules, anime.js 4, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-05-project-index-homepage-design.md` (approved 2026-12-05). Approved prototype for look and timing: `.superpowers/brainstorm/1934-1796436215/content/index-prototype.html`.

## Global Constraints

- Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`AGENTS.md`); for the case-study morph read `01-app/02-guides/view-transitions.md` and reuse `src/components/Morph.tsx`.
- Tests: Playwright only, against a production build: `npm run build`, then `npx next start -p 3001`, then `PLAYWRIGHT_BASE_URL=http://localhost:3001 npx playwright test --workers=1`. One server, one browser (the machine is low on RAM). Never touch ports 5173 or 8000.
- Only `transform` and `opacity` animate, except the index palette cross-fade (`background-color`, `color`, 450 ms ease-in-out). Slab flip 600 ms `outExpo`. Micro states use `--dur-micro`. Everything respects `prefers-reduced-motion`.
- Desktop/phone breakpoint for the index: 820 px.
- No prices anywhere. Every project keeps its provenance line. No project is called client work.
- Every palette pair passes 4.5:1.
- Pills and every control at least 44 × 44 px; visible `:focus-visible` on all of them.
- The `h1` copy, exactly: `James Patrick De Mesa, full-stack software engineer. Systems your business runs on; websites it’s found by.`
- Commit after each task with a conventional message ending in the attribution line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.

## Review Focus

- **Rapid hovering across many names:** the slab must always land on the last hovered project, never a stale face → test in Task 4.
- **A dial filter that removes the active project:** the active project falls back to the first visible one and the colours follow → test in Task 3.
- **Short laptop screens (1280 × 720, 1024 × 768):** every name visible above the dial with no overlap → test in Task 3.
- **Keyboard-only visitors:** Tab through names activates each; the dial works with arrow keys; the open panel returns focus to its name → tests in Tasks 3 and 5.
- **Old links shared before this redesign** (`/#work`, `/#featured`, `/#rowszeins-delight`, `/#thread-and-form`) still land somewhere sensible → test in Task 6.

---

## File structure

| File | Responsibility |
| --- | --- |
| `src/data/projects.ts` (modify) | `index` palette and optional `slabBack` per project |
| `src/lib/contrast.ts` (create) | WCAG contrast ratio of two hex colours |
| `src/lib/project-index.ts` (create) | dial sides, filtering, counts, active fallback |
| `src/components/pills/SitePills.tsx` + `.module.css` (create) | floating pills and the name menu, on every page |
| `src/components/index/ProjectIndex.tsx` + `.module.css` (create) | the index screen: state, list, statement, layout |
| `src/components/index/Slab.tsx` + `.module.css` (create) | the CSS 3D slab and its two faces |
| `src/components/index/Dial.tsx` + `.module.css` (create) | the radiogroup dial and needle |
| `src/components/index/motion.ts` (create) | anime.js choreography (flip, list FLIP, needle, entrance, tilt) |
| `src/components/index/ProjectPanel.tsx` + `.module.css` (create) | in-place details for projects without a case study |
| `src/components/home/Section.tsx` (create) | a plain titled homepage section (replaces `Sheet` there) |
| `src/components/live/RowszeinLiveDemo.tsx` + `.module.css` (create) | the sale demo, stack and phone demo, standalone |
| `src/components/live/ThreadAndFormLiveDemo.tsx` + `.module.css` (create) | the style-controls demo, standalone |
| Deleted at the end | `SiteHeader.tsx`, `HeroShowcase.tsx`/`.module.css`, `Intro.tsx`, `home/WorkSheet.*`, `home/sheets.ts` (its `sheetHeading` moves to `Section.tsx`) |

---

### Task 1: Project palettes and the index logic

**Files:**
- Modify: `src/data/projects.ts` (the `Project` interface and every entry)
- Create: `src/lib/contrast.ts`, `src/lib/project-index.ts`
- Test: `tests/project-index-logic.spec.ts` (pure logic, in the style of `tests/stack-flow.spec.ts`)

**Interfaces:**
- Produces:
  - `interface IndexPalette { bg: string; ink: string }`; `Project.index: IndexPalette` (required); `Project.slabBack?: Shot`
  - `contrastRatio(a: string, b: string): number` (hex `#rrggbb`, WCAG 2.2 relative luminance)
  - `type DialSide = 'software' | 'web'`; `type DialFilter = DialSide | 'all'`
  - `sideOf(project: Project): DialSide` (`experiments` counts as `software`)
  - `visibleProjects(list: Project[], filter: DialFilter): Project[]` (keeps `projects.ts` order)
  - `dialCounts(list: Project[]): Record<DialFilter, number>`
  - `activeAfterFilter(list: Project[], filter: DialFilter, activeSlug: string): string` (the active slug if still visible, else the first visible slug)

- [ ] **Step 1: Write the failing tests**

```ts
test('every project has an index palette that passes 4.5:1', () => {
  for (const p of projects) expect(contrastRatio(p.index.bg, p.index.ink), p.slug).toBeGreaterThanOrEqual(4.5);
});
test('contrast of black on white is 21', () => expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1));
test('the dial counts', () => expect(dialCounts(projects)).toEqual({ all: 10, software: 5, web: 5 }));
test('experiments sit on the systems side', () => {
  expect(sideOf(projects.find((p) => p.slug === 'page-fishing')!)).toBe('software');
});
test('filtering keeps the data order', () => {
  expect(visibleProjects(projects, 'web').map((p) => p.slug)).toEqual(['thread-and-form', 'this-site', 'kinetix-athletics', 'valence-capital', 'nexus-ai']);
});
test('a filter that hides the active project falls back to the first visible', () => {
  expect(activeAfterFilter(projects, 'web', 'quickaid')).toBe('thread-and-form');
  expect(activeAfterFilter(projects, 'software', 'quickaid')).toBe('quickaid');
});
```

- [ ] **Step 2: Run them and see them fail** — `npx playwright test tests/project-index-logic.spec.ts --workers=1` → FAIL (modules not found).

- [ ] **Step 3: Add the palettes and implement the two modules.** Palettes (bg / ink), from the approved prototype:

| slug | bg | ink |
| --- | --- | --- |
| rowszeins-delight | #f3d9de | #3a1420 |
| thread-and-form | #ebe3d6 | #1a1612 |
| quickaid | #d3e2f4 | #0d2546 |
| this-site | #e3e4df | #141619 |
| kinetix-athletics | #e4f06a | #141414 |
| meetingmode | #d5ecdf | #0f3020 |
| valence-capital | #d6dbe7 | #0c1630 |
| portfolio-cms | #e4e0d6 | #1d1b17 |
| nexus-ai | #1c1e2e | #e6e7ff |
| page-fishing | #cfe8ee | #0b2a36 |

`slabBack`: Rowszein `rowszeinScreen('record-sale')`; QuickAid `{ src: '/work/quickaid/apply-address.jpg', width: 2304, height: 1381 }`.

- [ ] **Step 4: Run the tests** — same command → PASS. Also `npm run typecheck` → no errors.

- [ ] **Step 5: Commit** — `feat: every project gets its own palette, and the index's filtering rules`

---

### Task 2: Floating pills replace the header on every page

**Files:**
- Create: `src/components/pills/SitePills.tsx`, `src/components/pills/SitePills.module.css`
- Modify: `src/components/ask/AskPanel.tsx` (accept `triggerClassName?: string` for its button), `src/app/page.tsx`, `src/app/work/layout.tsx`, `src/app/not-found.tsx` (render `<SitePills onHome={…} />` instead of `<SiteHeader …/>`), `src/app/globals.css` (move the `site-header` view-transition rules to `site-pills`)
- Delete: `src/components/SiteHeader.tsx`
- Test: `tests/pills.spec.ts`; update selectors in `tests/ask.spec.ts` and `tests/inquiry.spec.ts` that target the old header

**Interfaces:**
- Consumes: `AskPanel`, `inquiryHref` and `site` from `src/data/site.ts`
- Produces: `SitePills({ onHome }: { onHome: boolean })`. Colours come from `--pill-bg` / `--pill-ink`, defaulting to `var(--ink)` / `var(--chalk)`; Task 3 sets them while the index is on screen. Root element `<nav aria-label="Site">` with `[view-transition-name:site-pills]`.

- [ ] **Step 1: Write the failing tests** (`tests/pills.spec.ts`), for each of `/`, `/work`, `/work/rowszeins-delight` and a 404 path:
  - the name pill, "Ask about my work" and "Start a project" are visible and each `boundingBox().height >= 44`;
  - there is no `header` element with the old nav links (`getByRole('banner')` count 0 on `/`);
  - clicking the name pill opens a menu with links named Work, Services, Process, About and Contact (`/work`, `#services`, `#process`, `#about`, `#contact` on `/`; `/work`, `/#services`, `/#process`, `/#about`, `/#contact` elsewhere); Escape closes it and focus returns to the name pill;
  - "Start a project" opens the inquiry dialog (`getByRole('dialog', { name: 'Start a project' })`), and Ask opens its dialog.

- [ ] **Step 2: Run** — `npm run build && npx next start -p 3001` (keep it running for the rest of the plan; rebuild after each task), then `PLAYWRIGHT_BASE_URL=http://localhost:3001 npx playwright test tests/pills.spec.ts --workers=1` → FAIL.

- [ ] **Step 3: Implement `SitePills`.** Fixed to the top corners at the page padding; name pill (ghost style: transparent with an inset 1 px ring in `--pill-ink`) on the left, a `<button aria-expanded aria-controls>` disclosure for the menu; Ask and Start a project (filled: `--pill-ink` background, `--pill-bg` text) on the right. The Start link is a real `mailto:` `inquiryHref` with `data-inquiry` so it works before hydration. IBM Plex Mono 13 px. On phones the name pill shortens to "J.P. De Mesa" under 360 px.

- [ ] **Step 4: Run** `pills.spec.ts`, `ask.spec.ts` and `inquiry.spec.ts` → PASS.

- [ ] **Step 5: Commit** — `feat: floating pills instead of a header bar, on every page`

---

### Task 3: The index screen, without motion

**Files:**
- Create: `src/components/index/ProjectIndex.tsx` + `.module.css`, `src/components/index/Slab.tsx` + `.module.css`, `src/components/index/Dial.tsx` + `.module.css`
- Modify: `src/app/page.tsx` (render `<ProjectIndex />` first in `<main>`, in place of `<Intro />` and `<WorkSheet />`)
- Test: `tests/project-index.spec.ts`

**Interfaces:**
- Consumes: Task 1's `visibleProjects`, `dialCounts`, `activeAfterFilter`, `sideOf`, `Project.index`, `Project.slabBack`
- Produces (used by Tasks 4 and 5):
  - `ProjectIndex()`: root `<section id="index" aria-labelledby="index-title" data-active={slug} data-filter={filter}>`; sets `--index-bg`/`--index-ink` on itself, and `--pill-bg`/`--pill-ink` on `document.documentElement` while the section intersects the viewport (removes them when it leaves).
  - Each row: `<li data-slug data-side hidden={!visible}>` holding a `next/link` to `project.caseStudy` when present, else a `<button type="button" data-opens-panel>`; beside it `<span data-meta>` with number, medium, the provenance up to its first comma or " for ", and year.
  - `Slab({ front, back, shownSlug }: { front: Shot; back: Shot; shownSlug: string })`: root `data-shown={shownSlug}`; faces are `next/image` (`front` with `priority` and `sizes="(min-width: 820px) 34vw, 86vw"`); `posterFit: 'contain'` posters are matted, not cropped.
  - `Dial({ filter, counts, onChange }: { filter: DialFilter; counts: Record<DialFilter, number>; onChange: (f: DialFilter) => void })`: `role="radiogroup" aria-label="Show systems, everything, or websites"`, three `role="radio"` buttons named SYSTEMS, ALL and WEBSITES with their counts, roving tabindex, Left/Right/Home/End keys, needle drag that snaps to the nearest stop (beyond ±30° from centre).
  - `h1#index-title` with the exact statement copy, bottom right on desktop, under the list on phones.

- [ ] **Step 1: Write the failing tests:**
  - **Without JavaScript** (`test.use({ javaScriptEnabled: false })`): the `h1` has the exact copy; all 10 names are present; case-study names are links to `/work/<slug>`; every row's meta contains its year; a slab image is present.
  - **Hover and focus:** hovering "QuickAid" sets `#index[data-active=quickaid]`, its computed `background-color` becomes `rgb(211, 226, 244)`, and the slab's front image `src` contains `quickaid`. Tabbing to "Thread & Form" does the same for `thread-and-form`.
  - **Dial:** counts read 10, 5 and 5; clicking WEBSITES hides the five systems rows (`hidden`), sets `aria-checked` on WEBSITES and moves `data-active` from `rowszeins-delight` to `thread-and-form`; with focus on the dial, ArrowLeft twice selects SYSTEMS.
  - **Geometry:** at 1440 × 900, 1280 × 720 and 1024 × 768, the last visible name's bottom is above the dial's top, and no name's box overlaps the slab's box.
  - **Phones** (375 × 812, touch): the slab is `position: sticky`, and after scrolling "Valence Capital" to the middle of the screen, `data-active` is `valence-capital`.
  - **Pills follow the palette:** while `#index` is on screen, the Start pill's background equals the active ink; after scrolling to `#contact` it equals the site ink.

- [ ] **Step 2: Run** `tests/project-index.spec.ts` → FAIL.

- [ ] **Step 3: Implement.** Names: Archivo `font-stretch: 125%`, weight 900, uppercase, letter-spacing −0.035em, size `min(4.4vw, 6.2vh)` clamped to 28–76 px on desktop, `clamp(26px, 8.4vw, 54px)` with `font-stretch: 110%` on phones; inactive names outlined with `-webkit-text-stroke: 1.5px var(--index-ink)` and `color: transparent`, the active name filled. Meta in IBM Plex Mono 11 px uppercase, `max-width: 24ch`. Desktop: the list is vertically centred on the left at `min(62vw, 980px)` wide; the slab is centred at about 70% across; the dial is at the bottom centre (340 × 150). Phones: normal flow, slab `position: sticky; top: 72px`; the active name is the one whose centre is nearest the viewport's middle (IntersectionObserver with a thin centre `rootMargin`). Without motion, changes are instant.

- [ ] **Step 4: Run** `project-index.spec.ts` and `pills.spec.ts` → PASS.

- [ ] **Step 5: Commit** — `feat: the homepage opens on an index of every project`

---

### Task 4: Motion

**Files:**
- Create: `src/components/index/motion.ts`
- Modify: `package.json` (add `animejs` `^4`), `Slab.tsx`, `Dial.tsx`, `ProjectIndex.tsx`
- Test: `tests/project-index-motion.spec.ts`

**Interfaces:**
- Consumes: Task 3's components and data attributes
- Produces, in `motion.ts`, every function a no-op or instant under reduced motion:
  - `flipSlab(spin: HTMLElement, direction: 1 | -1): Promise<void>`: rotateY ±180°, 600 ms `outExpo`, with a 0 → 0.35 → 0 translateZ lift
  - `reorderRows(leaving: HTMLElement[], staying: HTMLElement[], entering: HTMLElement[], before: Map<HTMLElement, DOMRect>): Promise<void>`: FLIP (leaving fade and slide out 260 ms with a 30 ms stagger; staying close up 620 ms; entering slide in with a 60 ms stagger)
  - `swingNeedle(needle: SVGGElement, degrees: number): void`: spring `outElastic(1, .55)`, 900 ms
  - `enterIndex(root: HTMLElement): void`: names rise 40 px with a 55 ms stagger; dial and pills fade up; nothing starts hidden before hydration (no CLS, no blank first paint)
  - `startTilt(target: HTMLElement): () => void`: pointer tilt (±0.35 rad × pointer offset on X, ±0.5 on Y, eased 6% per frame) and a 0.025-unit float; returns a stop function
- The slab keeps a queue: while a flip runs, later activations only update the target; when the flip lands, if the target differs, it flips again. The hidden face gets the target's image before each flip starts. `data-shown` updates when a flip lands.

- [ ] **Step 1: Write the failing tests:**
  - hovering Rowszein's, QuickAid, MeetingMode, Valence and Nexus 80 ms apart, then waiting 2 s, leaves `[data-shown]` at `nexus-ai`;
  - with `reducedMotion: 'reduce'`, a hover changes `data-shown` within 100 ms and the slab's inline `transform` has no `rotateY(180`;
  - cumulative layout shift (`PerformanceObserver` type `layout-shift`) stays under 0.1 across load plus five hovers;
  - after the page loads, every name's computed opacity is 1 within 2 s.

- [ ] **Step 2: Run** `tests/project-index-motion.spec.ts` → FAIL.

- [ ] **Step 3: Implement** `motion.ts` with per-function imports (`import { animate, createTimeline, stagger } from 'animejs'`) and wire it in. The palette cross-fade stays CSS (`transition: background-color 450ms var(--ease-in-out), color 450ms var(--ease-in-out)`). Tilt and float stop while the index is off screen.

- [ ] **Step 4: Run** the motion, index and pills specs → PASS.

- [ ] **Step 5: Commit** — `feat: the slab flips, the dial springs and the names move as one`

---

### Task 5: Opening a project

**Files:**
- Create: `src/components/index/ProjectPanel.tsx` + `.module.css`
- Modify: `ProjectIndex.tsx`, `Slab.tsx` (wrap the front face in `<Morph name={morphName(activeSlug)}>` when the active project has a case study), `src/app/work/quickaid/page.tsx` and `src/app/work/this-site/page.tsx` (wrap their hero images in `Morph`, as Rowszein and Thread & Form already do)
- Test: `tests/project-index-open.spec.ts`

**Interfaces:**
- Consumes: Tasks 3 and 4, `Morph`/`morphName` from `src/components/Morph.tsx`
- Produces: `ProjectPanel({ project, onReturn, onNext }: { project: Project; onReturn: () => void; onNext: () => void })`: `<section role="region" aria-labelledby aria-live="polite">` with the title (`h2`), a `dl` (Type = `medium`, Where from = `provenance`, Year), the summary, the project's `links` as external links, and "/Return" and "Next →" pill buttons.

- [ ] **Step 1: Write the failing tests:**
  - clicking "Rowszein’s Delight" navigates to `/work/rowszeins-delight` and its `h1` is visible;
  - clicking "Kinetix Athletics" (no case study) opens the panel: `h2` "Kinetix Athletics", its provenance text, a link to its live site; `/Return` has focus; the list is `inert`;
  - "Next →" shows the next visible project without a case study in the current filter (with case-study projects skipped, the next one is MeetingMode) and its palette applies;
  - Escape closes the panel and focus returns to the "Kinetix Athletics" button; the dial is usable again;
  - with reduced motion, open and close happen without animation and the same assertions hold.

- [ ] **Step 2: Run** → FAIL.

- [ ] **Step 3: Implement.** On open, the slab moves left and grows (desktop: about −14% of the viewport width, scale to half the viewport's width), the list slides out left with a 35 ms stagger and is set `inert`, the dial fades, and the panel's children rise in with a 70 ms stagger. Next cycles through visible projects without a case study, since projects with one navigate.

- [ ] **Step 4: Run** the open, index and motion specs, plus `case-studies.spec.ts` → PASS.

- [ ] **Step 5: Commit** — `feat: open a project from the index, in place or into its case study`

---

### Task 6: The rest of the homepage, without sheet chrome

**Files:**
- Create: `src/components/home/Section.tsx` (`Section({ id, title, titleId, tone, children })`: a `<section>` with the site's normal padding and an `h2`; also exports `sectionHeading`, the Archivo-wide heading class that replaces `sheetHeading`)
- Modify: `src/components/home/ServicesSheet.tsx`, `ProcessSheet.tsx`, `AboutContactSheet.tsx` (use `Section`, rename to `ServicesSection`, `ProcessSection`, `AboutContactSection`), `src/app/page.tsx`, `src/components/home/LegacyHash.tsx`
- Delete: `src/components/home/WorkSheet.tsx` + `.module.css`, `src/components/home/sheets.ts`, `src/components/Intro.tsx`
- Test: rewrite `tests/homepage.spec.ts` for the new page

**Interfaces:**
- Consumes: Task 3's `#index`
- Produces: homepage anchors `#index`, `#services`, `#process`, `#about` and `#contact` (the ids Task 2's menu links to)

- [ ] **Step 1: Rewrite `tests/homepage.spec.ts`:**
  - sections `#services`, `#process`, `#about` and `#contact` exist after `#index`, in that order, each with an `h2`;
  - no element on `/` has the sheet strip class (no "Sheet 0" text);
  - the `ProfilePage` and `ItemList` JSON-LD are still present and the `ItemList` has 10 items;
  - old links: `/#work` lands on `#index`; `/#featured` lands on `#index`; `/#rowszeins-delight` goes to `/work/rowszeins-delight#tour`; `/#thread-and-form` goes to `/work/thread-and-form#preview`;
  - keep the existing contact, inquiry and copy-email assertions that still apply.

- [ ] **Step 2: Run** → FAIL.

- [ ] **Step 3: Implement.** `LegacyHash` maps `#work` and `#featured` to `#index`. Copy is unchanged; only the sheet chrome goes.

- [ ] **Step 4: Run** `homepage.spec.ts` and `work-page.spec.ts` → PASS (`/work` still uses `Sheet`).

- [ ] **Step 5: Commit** — `feat: services, process, about and contact follow the index, without sheet chrome`

---

### Task 7: The live demos move to their case studies

**Files:**
- Create: `src/components/live/RowszeinLiveDemo.tsx` + `.module.css` (the live dashboard frame, `LayerStack` with its four layers, `StackToggle`, `SaleControls`, `PhoneDemo`, the status line; built from `HeroShowcase`'s software branch and `usePeek`), `src/components/live/ThreadAndFormLiveDemo.tsx` + `.module.css` (the web frame, `WebLayer`, `StyleControls`)
- Modify: `src/app/work/rowszeins-delight/page.tsx` (new `<section id="try" aria-labelledby="try-title">` titled "Try it: record a sale", right after the hero), `src/app/work/thread-and-form/page.tsx` (`<section id="try">` titled "Try it: restyle the storefront", before `#preview`), `src/components/stack/LayerStack.module.css` (move the hero-only poses into `RowszeinLiveDemo.module.css`, scoped to that component's root), `src/components/ask/actions.ts` (`focus_demo` pushes `/work/rowszeins-delight#try` or `/work/thread-and-form#try`; `show_section` with `work` pushes `/work`; remove `HERO_FOCUS_*`, `rememberHeroFocus`, `takeHeroFocus`)
- Delete: `src/components/HeroShowcase.tsx`, `src/components/HeroShowcase.module.css`
- Test: move `tests/live-demos.spec.ts` and `tests/stack.spec.ts` to the case-study URLs; update `tests/ask.spec.ts` for the new `focus_demo` destinations

**Interfaces:**
- Consumes: the existing `useRowszeinDemo`, `useIdleMount`, `LiveBoundary`, `LiveLayers` (`SoftwareLayer`, `WebLayer`), `LayerStack`, `RowszeinLayers`, `usePeek`, `stack-flow`
- Produces: `RowszeinLiveDemo()` and `ThreadAndFormLiveDemo()`, each with no props, mounting its live layer after idle (as today), with the poster image first so the section never shifts

- [ ] **Step 1: Retarget the tests** (the demos' behaviour is unchanged): replace `page.goto('/')` with the case-study URL plus `#try`, and hero-specific selectors with ones scoped to `#try`. Delete only assertions about the handoff between the two hero windows, the headline lines and the dimension thread, which no longer exist. List each deleted assertion in the commit message.

- [ ] **Step 2: Run** → FAIL (no `#try` sections).

- [ ] **Step 3: Implement** the two components and sections, and the `actions.ts` change. Delete `HeroShowcase` once nothing imports it (`npm run typecheck` and `npm run lint` clean).

- [ ] **Step 4: Run** `live-demos.spec.ts`, `stack.spec.ts`, `stack-flow.spec.ts`, `ask.spec.ts` and `case-studies.spec.ts` → PASS.

- [ ] **Step 5: Commit** — `feat: the live demos live in their case studies now`

---

### Task 8: Keep every claim true, and finish

**Files:**
- Modify: `src/data/projects.ts` (`this-site` summary), `src/app/work/this-site/page.tsx` (description, the "Try the software in the first screen" step, the hero screenshot's alt and caption, and copy that says the first screen holds software), `src/lib/site-knowledge.ts`, `src/app/llms.txt/route.ts`, `src/app/layout.tsx` (the metadata `description`, which mentions the guided tour on the homepage)
- Test: extend the existing no-prices test file (`tests/ask.spec.ts` or wherever `site-knowledge` is tested) with a claims check

**Interfaces:**
- Consumes: everything above

- [ ] **Step 1: Write the failing test:** the rendered text of `/`, `/work/this-site`, `/llms.txt` and the `site-knowledge` export contains none of `first screen`, `in the hero` or `on the homepage` near `demo` (regex `/(first screen|hero|homepage)[^.]{0,60}demo|demo[^.]{0,60}(first screen|hero|homepage)/i`), and still matches `/\$\s?\d|₱\s?\d{3,}|USD|price:/` zero times outside the sample sale data.

- [ ] **Step 2: Run** → FAIL on the current this-site copy.

- [ ] **Step 3: Rewrite the copy** so it describes the index (names, colour per project, the slab, the dial) and says the live demos sit in the Rowszein's Delight and Thread & Form case studies. New wording only where needed; mark every changed sentence in the PR description for the owner to review. The this-site hero screenshot is replaced by a new capture of the index at 1440 × 900 (`public/work/this-site/desktop-poster.jpg` and its case-study hero), taken from the production build.

- [ ] **Step 4: Full verification:**
  - `npm run lint`, `npm run typecheck`, then the full suite: `PLAYWRIGHT_BASE_URL=http://localhost:3001 npx playwright test --workers=1` → all pass;
  - screenshots of `/`, `/work/rowszeins-delight#try` and `/work/thread-and-form#try` at 375, 768, 1280 and 1440 in Chromium, Firefox and WebKit, reviewed against the spec and the global standards;
  - production LCP, CLS and homepage JS size before (`feat/drawing-set`) and after, plus the slab flip's frame rate under 4× CPU throttle in Chromium; record the numbers in the PR description;
  - grep shows no imports left of `SiteHeader`, `HeroShowcase`, `Intro`, `WorkSheet` or `home/sheets`.

- [ ] **Step 5: Commit** — `fix: the site describes itself as it is now`

---

## After the plan

The owner opens the PR from `feat/project-index` into `main` and closes PR #8. Before merging, the owner checks the slab on a real iPhone and on macOS Safari through the Vercel preview (Windows WebKit flattens `preserve-3d`).
