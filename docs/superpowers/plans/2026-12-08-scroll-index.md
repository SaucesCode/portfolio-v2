# One Index, Top to Bottom — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The homepage keeps the project index's rule all the way down. Below the index, the line at the middle of the screen fills in, the page takes its colours, and the one slab, now travelling with the reader, turns to that line's proof. Navigation becomes a wordmark, mono links, a full-screen index menu and a compass, and the site gets a custom solid "J" icon.

**Architecture:**
- A client `ActiveLineProvider` holds the active line. The index publishes its own line while it crosses the screen's middle; below that, one `IntersectionObserver` band reads `[data-line]` elements that server-rendered sections mark up.
- A page-wide `HomeStage` layer, sticky across `main`, renders the existing `Slab` from the active line. It sets `--page-bg`/`--page-ink` and updates the live favicon.
- Pure data (palettes, lines, the GitHub parse) lives in `src/lib/scroll-index/` and `src/lib/github/`, tested as logic specs.

**Tech Stack:** Next.js 16 App Router (read `node_modules/next/dist/docs/` first, per `AGENTS.md`), React 19, Tailwind 4, CSS modules, anime.js 4.5, Playwright, sharp (icons).

**Spec:** `docs/superpowers/specs/2026-12-08-scroll-index-design.md`

## Global Constraints

- Native scrolling only: no smooth-scroll library, no wheel takeover, no pinned scenes.
- Animate transform and opacity only, plus the index's existing 450 ms page-colour cross-fade. Motion tokens are in `globals.css`. Respect `prefers-reduced-motion` (instant swaps, slab cross-fade).
- No content hidden until it animates: without JavaScript, and to screen readers, every section's full text is present. Inactive state is opacity, never `display:none` or `aria-hidden`.
- Every palette passes 4.5:1 for text and 3:1 for outlines and controls, including details shown at rest opacity.
- No prices, no invented artefacts, provenance labels stay, Horology excluded, MeetingMode popup only. The full name is "James Patrick De Mesa".
- Breakpoint: 820 px (`(max-width: 819.98px)` is phone), the index's existing one.
- Tests: Playwright only, run with `bash .superpowers/tmp/serve-test.sh [--no-build] <specs>` (builds, serves :3001 with mocks, `--workers=1`). Never touch ports 5173 or 8000. Don't read `.env.local`.
- Many files are CRLF. Edit with the Edit tool or line-ending-preserving scripts.
- Commit per task. Do not push.

## Rulings carried from planning (deviations from the spec, ledger them at Task 1)

- **GitHub data comes from the public contributions page, not GraphQL with a token.** `https://github.com/users/SaucesCode/contributions` is by definition what a signed-out visitor sees, which is the spec's binding rule ("matches the public profile"). A token for the owner's own account would include private contributions. No `GITHUB_TOKEN` is needed. Cost if wrong: GitHub changes that HTML; the parse then throws and the link card shows.
- **The Contact face is a visual mirror of real buttons that sit in the contact section.** Tab order follows the DOM, and the sticky layer cannot sit after the contact copy, so the real choice buttons live in DOM order after the "Have something to build?" copy. They are visible on phones and visually hidden but focusable at ≥ 820 px. The slab's face draws them (`aria-hidden`, `tabIndex={-1}`, clickable) and shows the focus ring of whichever real button has focus. This keeps the spec's "copy → choices" keyboard order. Cost if wrong: a voice-control user on desktop targets the hidden buttons by name, which still works.
- **The slab's images keep their alt text.** The spec says "the slab stays `aria-hidden`", but today its visible face is announced, and that stays. Only the mirror Contact face is `aria-hidden`.
- **The wordmark is a link to `/` that opens the menu when JavaScript runs** (`aria-haspopup="dialog"`). That is the no-JS fallback; today's pill menu has none.

## Review Focus

1. **Flinging the page** (End key, or dragging the scrollbar from Services to the footer): the slab lands on the Contact face and the page ends in the closing palette, never on a face from mid-flight. Test in Task 6.
2. **Resizing across 820 px with a line active:** the layer switches between the column and the phone card, the active line stays the same, and nothing overlaps the content. Test in Task 3.
3. **Arriving mid-page by hash** (`/#process`, or legacy `/#featured` → `#index`): after hydration the active line is the one at the band, not the index's first project. Test in Task 4.
4. **A project opened in place, then scrolled away:** once the index leaves the band the panel closes (as Return does), so the slab never shows a service face beside Kinetix's details. Test in Task 3.
5. **Back from a case study** (the Morph transition in reverse): the homepage returns with the index's active project, its colours and the slab in the index position. Test in Task 3.

---

### Task 1: The "J" mark, for the owner's eye

**Files:**
- Create: `src/lib/icon.ts`, `scripts/icon-previews.mjs`
- Test: `tests/scroll-index-logic.spec.ts` (new)

**Interfaces:**
- Produces: `export const J_PATH: string`, an SVG path on a 32 × 32 grid; `export function iconSvg(bg: string, ink: string): string`, a complete `<svg>` with a 32 × 32 viewBox: a square filled with `bg`, and the J cut out of it with `fill-rule="evenodd"` over an `ink` backing, so the letter reads in `ink`. Used by Task 9 and by the live favicon.

- [ ] **Step 1: Write the failing test** `icon svg is a square with the J cut out` in `tests/scroll-index-logic.spec.ts`: `iconSvg('#f3d9de', '#3a1420')` contains `viewBox="0 0 32 32"`, contains `#f3d9de` and `#3a1420`, contains `J_PATH`, starts with `<svg` and ends with `</svg>`.
- [ ] **Step 2:** Run `bash .superpowers/tmp/serve-test.sh --no-build tests/scroll-index-logic.spec.ts`. Expected: FAIL, the module cannot be resolved.
- [ ] **Step 3: Draw the mark** in `src/lib/icon.ts`.
  - A heavy, wide J, with stem and bowl weights matching Archivo at width 125 and weight 900. The hook terminal is cut at the slab's resting tilt angle (read it from `Slab.module.css` `.tilt`).
  - Every edge sits on the 32-unit grid or on half units, so it is crisp at 16 px.
  - Square corners (radius ≤ 2 units).
  - Use `fill-rule="evenodd"` so the J is a true cut-out.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Render previews.** `scripts/icon-previews.mjs` uses sharp to write PNGs at 16, 32, 180 and 512 px into `.superpowers/sdd/2026-12-08-scroll-index/icon/`, in the dark ink (`#141619`/`#e3e4df`) and in three project palettes. Write a contact sheet, `sheet.png`, which also places the 16 px tab size at 1× next to a browser-tab mock-up.
- [ ] **Step 6: STOP for the owner (the spec requires it).** Show `sheet.png`, ask for approval, revise until approved, and ledger the approval.
- [ ] **Step 7: Commit** `feat: the J mark` (`src/lib/icon.ts`, `scripts/icon-previews.mjs`, the test).

### Task 2: Palettes and lines (pure data)

**Files:**
- Modify: `src/data/services.ts` (add `lead`), `src/lib/contrast.ts` (add `blend`)
- Create: `src/lib/scroll-index/lines.ts`
- Test: `tests/scroll-index-logic.spec.ts`

**Interfaces:**
- Produces, in `lines.ts`:
  - `export interface Palette { bg: string; ink: string }`
  - `export type SectionId = 'index' | 'services' | 'process' | 'about' | 'contact'`
  - `export type LineFace = { kind: 'project'; slug: string } | { kind: 'step'; index: number } | { kind: 'github' } | { kind: 'contact' }`
  - `export interface Line { key: string; section: SectionId; order: number; palette: Palette; face: LineFace }`
  - `export const processPalettes: Palette[]` (5 entries)
  - `export const closingPalette: Palette`
  - `export const REST_OPACITY: number` (detail text at rest)
  - `export function indexLine(project: Project): Line`, with key `project:<slug>`, `order` = index in `projects`
  - `export const pageLines: Line[]`: services → steps → about → contact, keys `service:<id>`, `step:<n>`, `about`, `contact`, orders from 100, strictly increasing
  - `export function lineByKey(key: string): Line | undefined`
  - `export function menuPalette(dest: 'home' | 'work' | 'services' | 'process' | 'about' | 'contact', indexPalette: Palette): Palette`
- In `contrast.ts`: `export function blend(fg: string, bg: string, alpha: number): string`, returning a hex colour.
- In `services.ts`: `Service.lead: string`, a slug that is one of its `examples`. Leads are applications → `rowszeins-delight`, backend → `portfolio-cms`, wordpress → `kinetix-athletics`, websites → `valence-capital`. Backend's examples become `['portfolio-cms', 'rowszeins-delight']` so the lead is listed first. Websites keeps `['valence-capital', 'nexus-ai']`.

- [ ] **Step 1: Write the failing tests** in `tests/scroll-index-logic.spec.ts`:
  - `every line palette passes 4.5:1, and 4.5:1 for details at rest`: for each of `pageLines`, `contrastRatio(bg, ink) >= 4.5` and `contrastRatio(bg, blend(ink, bg, REST_OPACITY)) >= 4.5`.
  - `process palettes step from light toward the closing dark`: the relative luminance of `processPalettes[i].bg` strictly decreases over i, `processPalettes[4]` is darker than `processPalettes[0]`, and the closing palette's `bg` is darker than all of them.
  - `closing palette is the same in both schemes`: `closingPalette` equals `{ bg: '#141619', ink: '#e3e4df' }`.
  - `consecutive service lines never share a colour or a face`.
  - `every service lead is one of its examples, listed first`.
  - `line keys are unique and orders increase`.
  - `menuPalette`: `work` returns the given index palette; `services` returns the applications lead's (`rowszeins-delight`) palette; `process` returns `processPalettes[0]`; `about` and `contact` return `closingPalette`.
  - `blend('#000000', '#ffffff', 0.5)` is close to `#808080` (±1 per channel).
- [ ] **Step 2:** Run them. Expected: FAIL, missing exports.
- [ ] **Step 3: Implement.**
  - Design the five process stops. Each step's `ink` is dark on the light stops and light (`#e3e4df`-family) from stop 3, chosen so every test passes. Hues warm-to-neutral, toward `#141619`.
  - `REST_OPACITY` is the lowest value at or above 0.6 that passes for every palette.
- [ ] **Step 4:** Run them. Expected: PASS. Also run `tests/project-index-logic.spec.ts` and `tests/homepage.spec.ts` (services data changed). Expected: PASS.
- [ ] **Step 5: Commit** `feat: palettes and lines for the scroll index`.

### Task 3: The active line, the travelling slab, and Services as lines

**Files:**
- Create:
  - `src/components/home/ActiveLine.tsx` (provider and hooks)
  - `src/components/home/HomeStage.tsx` and `HomeStage.module.css` (sticky layer and slab)
  - `src/components/home/Lines.module.css` (shared line styles)
  - `tests/scroll-index.spec.ts`
- Modify:
  - `src/components/index/ProjectIndex.tsx` and `.module.css`: remove `Slab`, `turned`, `SlabWarmup`, the pill colour effects; publish to the provider; the panel parts query the document for `[data-stage]` and `[data-slab-foot]`.
  - `src/components/index/Slab.tsx`: `SlabFace` gains a node variant.
  - `src/components/index/motion.ts` (only if the open pose needs the layer's rect).
  - `src/components/home/ServicesSection.tsx`, `src/components/home/Section.tsx` and `Section.module.css` (transparent background, page ink), `src/app/page.tsx`.

**Interfaces:**
- Consumes: Task 2's `Line`, `indexLine`, `pageLines`, `lineByKey`, `REST_OPACITY`.
- Produces:
  - In `Slab.tsx`: `export type SlabFace = { shot: Shot; alt: string; fit?: 'cover' | 'contain' } | { node: ReactNode; label: string }`. A node face renders `node` in place of the image.
  - In `ActiveLine.tsx`:
    - `export function ActiveLineProvider({ children, faces }: { children: ReactNode; faces: { github: ReactNode } })`
    - `export function useActiveLine(): { line: Line; indexOpen: boolean; turned: boolean; setTurned(v: boolean): void; contactFocus: Need | null; setContactFocus(id: Need | null): void }` (`Need` from `src/lib/inquiry/rules.ts`)`
    - `export function usePublishIndex(line: Line, open: boolean, atBand: boolean): void`
  - `[data-slab]`'s `data-shown` is the project slug for project faces and the line key for other faces (`step:2`, `about`, `contact`).
  - DOM contract: a line element is `<div data-line="<key>" class={lines.line}>` containing `.lineName` (with `data-text` = its text, for the fill layer) and `.lineDetails`. The provider sets `data-active` on the active line element and `data-active-section="<SectionId>"` on `main`.
  - `HomeStage` is rendered as the last child of `main` and spans every row: `main` is `display:grid; grid-template-rows: repeat(<sections>, auto)`, and the layer is `grid-row: 1 / -1; position: sticky; top: 0; align-self: start`.
- Behaviour:
  - The page colours are `--page-bg`/`--page-ink` on `main`, from the active line's palette, with the 450 ms transition. The server default is `indexLine(projects[0])`'s palette.
  - The band is an `IntersectionObserver` on `main [data-line]` with `rootMargin: '-50% 0px -50% 0px'`. On phones it is `-62% 0px -38% 0px`, under the card, matching the index.
  - A gap keeps the last line.
  - When the index is at the band, its published line wins.
  - When the index leaves the band while a project is open in place, the index calls its `closeProject()`.
- Services line markup: the `h3` name is the `.lineName`. `.lineDetails` holds the description, a mono `Covers <from> → <to>` line from `span`/`stackStops`, and both examples as links to their case study or `/work#work-<slug>`. The section label and `h2` "What I build" stay.
- Turn-over is shown for index lines with `slabBack` and for every service line (the back face is the other example's poster). It resets when the line changes.

- [ ] **Step 1: Write the failing tests** in `tests/scroll-index.spec.ts`, as a describe run at the default projects (1440 × 900 and 390 × 844). Helper `toBand(page, key)` scrolls `[data-line="<key>"]` so its centre sits at the band (the phone band on Mobile) and waits until `main[data-active-section]` settles.
  - `each service line, at the band, sets the page colours and the slab`: for each service, `main` has CSS `background-color` equal to `rgb(<lead bg>)`, `[data-slab]` has `data-shown="<lead slug>"`, and the line has `data-active`.
  - `scrolling back into the index restores its active project`: hover Thread & Form (desktop) or scroll its name under the card (phone). Go down to `service:wordpress`, come back to the top. `data-shown` is `thread-and-form` and the background is Thread & Form's.
  - `a gap between lines keeps the last line`: scroll so the band sits between two service lines. The active line is unchanged.
  - `the slab stays on screen from the index to the last service`: the bounding box of `[data-slab] [data-stage]` is within the viewport at each service line. On desktop its right edge is at least `0.55 * innerWidth`, and it never overlaps any `.lineName` box.
  - `resizing across 820 px keeps the active line and clears the content` (Review Focus 2): at `service:backend`, resize to 390 × 844, then back to 1440 × 900. `data-active` is still on `service:backend` each time, and the stage never overlaps `.lineDetails` text boxes.
  - `a project open in place closes when the index leaves the band` (Review Focus 4): open Kinetix, scroll to `service:applications`. No `[data-panel]`, and `data-shown="rowszeins-delight"`.
  - `back from a case study restores the index` (Review Focus 5): click Rowszein's Delight, `page.goBack()`. `#index` is in view, `data-shown="rowszeins-delight"`, and the background is Rowszein's.
  - `without JavaScript every service is filled and its details are at full strength` (a `javaScriptEnabled: false` context): each `.lineName::after` opacity is `1`, each `.lineDetails` opacity is `1`.
  - `reduced motion swaps colours at once`: with `reducedMotion: 'reduce'`, the computed `transition-duration` of `main`'s background is `0s`.
- [ ] **Step 2:** Run `bash .superpowers/tmp/serve-test.sh tests/scroll-index.spec.ts`. Expected: FAIL, no `[data-line]`.
- [ ] **Step 3: Implement** the provider, the stage layer and the Services lines.
  - **Fill.** `.lineName` is outlined (`-webkit-text-stroke` 1.5px `var(--page-ink)`, transparent fill). `::after { content: attr(data-text) }` sits over it in `var(--page-ink)`, at opacity 1 under `html:not([data-js])`. With JS, its opacity follows `[data-active]` over 200 ms. Inside `@supports (animation-timeline: view())` and `(prefers-reduced-motion: no-preference)`, it uses keyframes `0% {opacity:0} 50% {opacity:1} 100% {opacity:0}` over `animation-range: cover 30% cover 70%`.
  - **Details.** `.lineDetails` is at `REST_OPACITY` unless `[data-active]`, and only under `html[data-js]`.
  - **Phone card.** It is the layer at `height: var(--card-h)` with `--card-h: 38svh`. The index's phone list and the sections reserve that height above their content.
- [ ] **Step 4:** Run `tests/scroll-index.spec.ts` plus the index suites (`project-index*.spec.ts`, `homepage.spec.ts`, `case-studies.spec.ts`). Expected: PASS. A test that encodes the slab living inside `#index` is retargeted to `[data-slab]`, and that retargeting is ledgered as a ruling.
- [ ] **Step 5: Commit** `feat: the slab travels and the services are lines`.

### Task 4: Process and FAQ

**Files:** modify `src/components/home/ProcessSection.tsx` and `.module.css`, `src/components/home/HomeStage.tsx` (the step face). Test: `tests/scroll-index.spec.ts`.

**Interfaces:**
- Consumes: `processPalettes` and `pageLines` (`step:0`…`step:4`) from Task 2, and the line DOM contract and `SlabFace` node variant from Task 3.
- Produces:
  - Step lines: `.lineName` is an `h3` with `phase.title`, and `.lineDetails` holds `phase.note` and `phase.pay`.
  - The step face (a node face): the step number `01`…`05` in the wide face at about 40 % of the face height, the title, and the pay line, in that step's palette.
  - FAQ: the three questions stay as `h3` + answer, always at full strength, not lines.

- [ ] **Step 1: Write the failing tests:**
  - `each process step sets its stop and a typographic face`: at `step:n`, the background equals `processPalettes[n].bg`, `data-shown="step:n"`, and the visible face's text contains `String(n + 1).padStart(2, '0')` and `phases[n].title`.
  - `the FAQ is always readable and never a line`: the three questions have no `data-line`, and their answers are at opacity 1.
  - `arriving at /#process sets the line at the band, not the index's` (Review Focus 3): `page.goto('/#process')`, then wait for the scroll to settle. `main[data-active-section]` is `process`, and `data-shown` starts with `step:`.
  - `/#featured still lands on the index`: the background is the index's first project's.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Step faces render `data-shown="step:n"` (the Slab's `data-shown` is the target's key for non-project faces).
- [ ] **Step 4:** Run `scroll-index.spec.ts` and `homepage.spec.ts`. Expected: PASS. The homepage spec's process assertions are kept, and changed only where they named old markup.
- [ ] **Step 5: Commit** `feat: the process walks the page into the dark`.

### Task 5: About and the GitHub graph

**Files:**
- Create:
  - `src/lib/github/contributions.ts`
  - `src/components/home/GithubFace.tsx` (server)
  - `tests/fixtures/github-mock.mjs` and `tests/fixtures/github-contributions.html`
- Modify:
  - `src/components/home/AboutContactSection.tsx` (the About line, the closing palette)
  - `src/app/page.tsx` (fetch, then pass `faces.github`)
  - `.superpowers/tmp/serve-test.sh` (start the mock on :3093 before the build; pass `GITHUB_BASE_URL=http://127.0.0.1:3093` to the build and to start; stop :3093)
  - `.env.example` (document `GITHUB_BASE_URL` as tests only)
- Test: `tests/scroll-index-logic.spec.ts`, `tests/scroll-index.spec.ts`

**Interfaces:**
- Produces:
  - `export interface Contributions { total: number; days: { date: string; level: 0 | 1 | 2 | 3 | 4 }[] }`
  - `export function parseContributions(html: string): Contributions`. It throws `Error('Unrecognised contributions page')` when it finds no days or no total.
  - `export async function getContributions(): Promise<Contributions>`. It fetches `${process.env.GITHUB_BASE_URL ?? 'https://github.com'}/users/${site.githubHandle}/contributions` with `next: { revalidate: 86400 }` and a 5 s timeout. It throws on a non-OK response, a timeout or a parse failure.
  - `GithubFace({ data }: { data: Contributions | null })`. With data, it renders an SVG grid of 7-row week columns in GitHub's dark greens (levels 0–4: `#161b22 #0e4429 #006d32 #26a641 #39d353`), the caption `<total> contributions in the last year`, and a link `github.com/SaucesCode`. With `null`, it renders the link card ("GitHub · SaucesCode", the link, no grid).
  - The About line key is `about`; the h2 "About me" (`#about-title`) is its `.lineName`.

- [ ] **Step 1: Capture the fixture.** Fetch the public contributions page once and save it as `tests/fixtures/github-contributions.html`. Read the markup: the per-day cells and their date and level attributes, and the yearly total heading. Then write the failing logic tests:
  - `parses the public contributions page`: the fixture yields 365–371 days, every level is 0–4, and the total equals the heading's number.
  - `throws on a page it does not recognise`: `parseContributions('<html></html>')` throws.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement** `contributions.ts` and the mock, which serves the fixture at `/users/SaucesCode/contributions` and 404 otherwise. Read the caching section of `node_modules/next/dist/docs/01-app` and confirm what a failed `fetch` revalidation serves. Ledger the finding as a ruling: if Next keeps the last good response, the "last good graph" requirement is met; if not, say what serves instead.
- [ ] **Step 4: Write the failing e2e test** `About shows the GitHub graph in the closing palette`: at `about`, the background is `closingPalette.bg`, `data-shown="about"`, the face has more than 300 `rect` cells, and its caption matches `/^\d[\d,]* contributions in the last year$/`. Run it. Expected: FAIL. Then implement the About line and `page.tsx` (`getContributions()` inside try/catch, `null` on failure). Run it. Expected: PASS.
- [ ] **Step 5: Check the fallback once by hand:**
  1. Build with `GITHUB_BASE_URL=http://127.0.0.1:9`.
  2. Load `/` and scroll to About.
  3. The face shows the link card and no grid.
  4. Ledger the result.
  It is not in the suite, because it needs a second production build.
- [ ] **Step 6: Commit** `feat: About shows the GitHub year`.

### Task 6: Contact — the first question

**Files:**
- Create: `src/components/home/ContactChoices.tsx` (real buttons and the mirror)
- Modify:
  - `src/components/inquiry/open.ts` (adds `need`)
  - `src/components/inquiry/InquiryPanel.tsx` (applies `need`, focuses the next field)
  - `src/components/home/AboutContactSection.tsx` (the contact line; choices replace the "Start a project" button)
  - `HomeStage.tsx` (the contact face; the phone card hides at Contact)
- Test: `tests/scroll-index.spec.ts`, `tests/inquiry.spec.ts`

**Interfaces:**
- Consumes: `useActiveLine().contactFocus/setContactFocus`, and `needs` from `src/lib/inquiry/rules.ts`.
- Produces:
  - `openInquiry(opening?: string, need?: Need)`. `need` is set on the draft only when the draft has no `need`.
  - `ContactChoices({ mirror }: { mirror?: boolean })`. The real form is a `role="group"` labelled "What do you need?" with one `button` per `needs` entry; it is visually hidden at ≥ 820 px and visible below. The mirror is `aria-hidden`, its buttons are `tabIndex={-1}`, and it draws `data-focused` from `contactFocus`.
  - The contact line key is `contact`; "Have something to build?" (`#contact-title`) is its `.lineName`. The email, copy-email, links and colophon stay.

- [ ] **Step 1: Write the failing tests:**
  - `the contact line turns the slab to the first question` (desktop): at `contact`, the background is `closingPalette.bg`, `data-shown="contact"`, and the face shows the four `needs` labels.
  - `choosing a need on the slab opens the form with it chosen`: click "A WordPress site" on the face. The dialog is open, the `need` radio `wordpress` is checked, and focus is on the field after the need group.
  - `an earlier choice in the draft is not overwritten`: open the form from the nav, choose `website`, close it. Click "A WordPress site" on the face. `website` is still checked.
  - `keyboard order goes from the contact copy to the choices` (desktop): focus the last link inside the contact copy, press Tab. The focused element is the first real choice button, and the mirror's first button has `data-focused`.
  - `on phones the card hides at Contact and the choices are inline` (Mobile): `[data-stage]` opacity is `0`, the inline group is visible, and tapping a choice opens the form with it chosen.
  - `flinging to the end lands on Contact` (Review Focus 1): from `service:applications` press `End`, then wait 1.5 s. `data-shown="contact"` and the background is `closingPalette.bg`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The face is flat once the turn lands, and the tilt pauses while `line.face.kind === 'contact'` (call `startTilt`'s cleanup and restart it).
  - The phone card's opacity is 0 at Contact (opacity transition).
- [ ] **Step 4:** Run `scroll-index.spec.ts` and `inquiry.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: contact starts on the slab`.

### Task 7: The navigation — wordmark, mono links, the index menu

**Files:**
- Create: `src/components/nav/SiteNav.tsx`, `SiteNav.module.css`, `SiteMenu.tsx`, `SiteMenu.module.css`
- Delete: `src/components/pills/` (after its callers move)
- Modify: `src/app/page.tsx`, `src/app/work/layout.tsx`, `src/app/not-found.tsx`
- Test: `tests/nav.spec.ts`, which replaces `tests/pills.spec.ts`. Port every still-valid pills assertion and ledger each one dropped.

**Interfaces:**
- Consumes: `menuPalette` (Task 2), and the active line (Task 3) when on the homepage. SiteNav reads it if a provider is present, and otherwise uses the site ink.
- Produces:
  - `SiteNav({ onHome }: { onHome: boolean })`:
    - A fixed top bar.
    - Left: the wordmark `<a href="/" aria-haspopup="dialog" aria-expanded>` reading "James Patrick De Mesa". It is in Archivo at `font-stretch:125%`, weight 900, uppercase, and 15–17 px.
    - Right: two mono uppercase controls, "Ask" (opens `AskPanel` as now) and "Start a project" (`openInquiry()`). Each has a 1.5rem rule that scales from 0.35 to 1 on hover and focus (transform), and is at least 44 × 44.
    - Off the homepage, the bar gets `background: var(--wall)` once `scrollY > 8`.
  - `SiteMenu`: a native `<dialog>` opened with `showModal()`.
    - Its lines are Home (off the homepage only), Work, Services, Process, About, Contact, as giant outlined links.
    - The hovered or focused line fills, and the dialog's colours become `menuPalette(dest, indexPalette)`.
    - Escape and a "Close" button close it, and focus returns to the wordmark.
    - On the homepage the links point to `#index`, `#services`, `#process`, `#about`, `#contact`. Elsewhere, `/work` and `/#…`.
    - It opens and closes over 300 ms with opacity and transform, instantly with reduced motion.

- [ ] **Step 1: Write the failing tests** in `tests/nav.spec.ts`:
  - `the bar is a wordmark and two mono links, no pills`: no element has the old pill class. The wordmark's computed `font-stretch` is `125%`. "Ask" and "Start a project" are each at least 44 × 44.
  - `Ask opens the assistant and Start a project opens the form`.
  - `the wordmark opens the index menu, focus is trapped, Escape restores focus`.
  - `the menu takes each destination's colours`: hover "Process" and check the dialog background equals `processPalettes[0].bg`. Hover "About" and check it equals `closingPalette.bg`.
  - `menu links land on their sections`: on `/`, "Services" leads to `#services` in view. On `/work/rowszeins-delight`, "Process" leads to `/#process`.
  - `without JavaScript the wordmark links home`.
  - `on the homepage the bar takes the active line's ink`: at `service:wordpress`, the wordmark colour is Kinetix's ink.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement, then delete `src/components/pills/` and `tests/pills.spec.ts`.
- [ ] **Step 4:** Run `nav.spec.ts`, `ask.spec.ts`, `inquiry.spec.ts`, `case-studies.spec.ts`, `work-page.spec.ts` and `homepage.spec.ts`. Expected: PASS. Retargeted selectors (`navigation 'Site'` button → wordmark link) are ledgered.
- [ ] **Step 5: Commit** `feat: navigation set in the index's language`.

### Task 8: The compass

**Files:**
- Create: `src/components/nav/Compass.tsx`, `Compass.module.css`, `src/components/index/dial-geometry.ts` (the tick maths moved out of `Dial.tsx`)
- Modify: `src/components/index/Dial.tsx` (uses the geometry; its root gets `data-dial`), `src/components/home/HomeStage.tsx` (renders the compass)
- Test: `tests/scroll-index.spec.ts`

**Interfaces:**
- Produces:
  - `dialTicks(): { key: number; from: [number, number]; to: [number, number]; long: boolean }[]`
  - `export const compassAngle: Record<SectionId, number>` = `{ index: -60, services: -30, process: 0, about: 30, contact: 60 }`
  - `Compass()`:
    - A `<nav aria-label="Sections">` drawn as the dial at about 45 % scale, bottom-left.
    - Five links labelled Work, Services, Process, About and Contact, to `#index`…`#contact`. `aria-current="location"` marks `data-active-section`.
    - The needle swings with the dial's spring (`swingNeedle`), and jumps under reduced motion.
    - Shown only at ≥ 820 px, and only once `[data-dial]` is out of view (an `IntersectionObserver`). It enters with a 300 ms translate and scale from the dial's side.

- [ ] **Step 1: Write the failing tests:**
  - `the compass appears only after the dial leaves`: hidden at the top, visible at `service:applications`.
  - `the compass marks the current section and its links scroll there`: at `step:2` it is `aria-current` on Process. Click About and `#about` comes into view.
  - `no compass on phones`.
  - `the dial's ticks are unchanged`: the hero dial's tick `line` count and first and last coordinates equal the pre-change values (record them in the test).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `scroll-index.spec.ts` and `project-index-motion.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: the dial becomes a compass`.

### Task 9: Icons, static and live

**Files:**
- Replace: `src/app/icon.svg` with `iconSvg('#141619', '#e3e4df')`
- Create: `src/app/apple-icon.png` (180 px, from `scripts/icon-previews.mjs` extended with a `--write-app-icons` flag), `src/components/home/useLiveFavicon.ts`
- Modify: `HomeStage.tsx` (calls the hook)
- Test: `tests/nav.spec.ts`

**Interfaces:**
- Consumes: Task 1's `iconSvg`, and the active line's palette.
- Produces: `useLiveFavicon(palette: Palette): void`. On the homepage only, it sets `link[rel="icon"]`'s `href` to `data:image/svg+xml,` plus the encoded `iconSvg(palette.bg, palette.ink)` when the palette changes. On unmount it restores the original `href`.

- [ ] **Step 1: Write the failing tests:**
  - `the static icons are the J`: `/icon.svg` contains `J_PATH`, and `/apple-icon.png` is 180 × 180.
  - `the tab icon follows the active line on the homepage`: at `service:wordpress`, the icon `href` starts with `data:image/svg+xml` and contains an encoded `#e4f06a`.
  - `case studies keep the static icon`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `nav.spec.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: the J icon, live on the homepage`.

### Task 10: Verify the whole page

**Files:** only fixes found here. `src/app/work/this-site/page.tsx` and `src/lib/site-knowledge.ts` change only if they describe pills or the old sections.

- [ ] **Step 1: Claims.** Grep `src/` and `src/app/llms.txt` for `pill`, `Sheet`, `inverse` in copy, and any description of the homepage's sections, and fix what is no longer true. `ask.spec.ts`'s claims test must pass.
- [ ] **Step 2:** Run lint (`npx eslint src tests`), `npx tsc --noEmit`, and the full suite. Expected: all pass. Read every failure.
- [ ] **Step 3: Screenshots.** Take `/` at the index, each service, a step, About and Contact, plus the menu open, at 375, 768, 1280 and 1440, in Chromium, Firefox and WebKit, one browser at a time. Review them against the spec and the anti-goals, fix, and re-run the affected specs.
- [ ] **Step 4: Measure.** LCP, CLS and homepage JS before (`4be8a50`) and after; INP for a slab turn under 4× CPU throttle. The budgets are LCP < 2.5 s, CLS < 0.1 and INP < 200 ms. Ledger the numbers.
- [ ] **Step 5: Commit** `fix: …` for anything found, with the ledger line.
