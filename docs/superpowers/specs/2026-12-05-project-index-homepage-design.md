# The project index: a homepage that is the work

Status: approved by the owner · 2026-12-05 · branch `feat/project-index` (from `feat/drawing-set`)

## Why

The owner rejected every hero-plus-sections layout so far (the handoff, the exploded stack, the drawing set's stacking sheets) as generic, and every metaphor-led idea (receipt, departure board, fill-in sentence, dot field) as corny or meaningless. Shown 17 award-winning portfolios, the owner picked two: **Meech213** (navigation is a rotary dial; the work floats across a pale page) and **Belen Jones** (a giant list of project names; a 3D slab shows the hovered project; the page changes colour per project). What they share, and what the owner wants:

- **The work is the interface.** No headline-and-header hero; you browse the work from the first second.
- **Navigation is an object,** not a bar: a dial and floating pills.
- **Every motion shows something:** the slab carries real screens, the colour tells you which project you are on, the dial changes what is listed.

A throwaway prototype of this (`.superpowers/brainstorm/1934-1796436215/content/index-prototype.html`) was approved by the owner on 2026-12-05 with "this is it".

## Goals

- The homepage's first screen is the project index: every project's name in very large type, a 3D slab showing the active project's real screenshots, the page in that project's colours, a Systems/Websites dial, and floating pills instead of a header bar.
- It reads as designed by a person with taste: editorial, precise, not templated.
- A client can still tell within a few seconds who James is and what they build, and can start a project or ask the assistant from any screen.
- Nothing honest is lost: every project keeps its provenance label; no prices anywhere.
- Fast and accessible: LCP under 2.5 s, CLS under 0.1, full keyboard use, reduced-motion support, WCAG 2.2 AA contrast in every project palette.

## Non-goals

- New service, process or about pages (the drawing-set spec's phase 2 still owns those).
- Restyling the case-study pages beyond what the new pills and the open transition need.
- WebGL or shader effects (decided below; can be added later for one moment if wanted).

## Anti-goals (a failure even if it works)

- Motion for its own sake: anything that moves must show the work, the active project or the filter.
- A loading screen or intro that delays the work (Belen Jones' 15-second loader is the counter-example).
- Text the visitor cannot read: an outline name that fails contrast, or labels hidden behind the slab.
- Screens or claims presented as more than they are (client work, real data).

## Constraints

- Next.js 16 in this repo (`AGENTS.md`: read `node_modules/next/dist/docs/` before writing code), Tailwind 4, CSS modules, existing tokens in `globals.css`.
- Playwright is the only test runner; logic tests run through it as the existing `stack-flow.spec.ts` does.
- The owner's machine is low on RAM: one production server on port 3001, one browser, `--workers=1`. Ports 5173 and 8000 belong to another app and are never touched.
- Content rules: Thread & Form's placeholder press quotes stay hidden, Valence's competitor comparison stays hidden, Kinetix and Nexus placeholder claims are labelled, MeetingMode shows its popup only, Horology is excluded, and no project is called client work.

## Approaches (decided)

- **CSS 3D + anime.js (chosen by the owner).** The slab is an HTML box: two screenshot faces as optimized `next/image` images, thin edges, flipped with CSS 3D transforms; anime.js choreographs the flip, list, dial and open. It looks identical to the approved prototype (which used unlit flat images), loads no WebGL, keeps the screenshots crawlable and in the LCP path, and works where WebGL is off.
- **three.js + anime.js (rejected for now).** Same look, about 150 KB more script, a canvas search engines cannot read, a fallback image needed for weak devices and reduced motion. Only worth it for shader effects nobody has designed yet; three.js can later be added for a single moment.
- **GSAP instead of anime.js (not chosen).** Equivalent here; anime.js v4 is smaller with modular imports and is what the prototype used.

## Design

### The first screen: the index

- Full viewport, no header bar. Background and ink take the active project's palette; the colour change is a 450 ms ease-in-out cross-fade.
- **The list** (left on desktop): each project's name in Archivo at maximum width (`wdth` 125) and weight 900, uppercase, very large (about 4.4 vw, clamped). Inactive names are outlined; the active name is filled. Beside the active name, in IBM Plex Mono, its number, medium, short provenance and year, wrapped to at most 24 characters so it never reaches the slab.
- **Order:** the order of `projects.ts` (case studies first). Every project is listed, including Page Fishing; experiments count as Systems for the dial. *(My call.)*
- **The slab** (right on desktop): a 16:10 box with a thin edge in the project's ink, two faces, a soft floor shadow, a slight resting tilt, a gentle tilt toward the pointer and a slow float. Changing the active project flips the slab 180° (600 ms, `outExpo`) with the new project's screenshot on the face coming round; rapid changes queue so the slab always lands on the latest. Face images are each project's poster, and for Rowszein's Delight and QuickAid a second real screen on the back. *(My call: posters only for the others.)*
- **The dial** (bottom centre): a half-circle of ticks with a needle and three stops, SYSTEMS, ALL and WEBSITES, each with its count. Clicking a stop, dragging the needle or using arrow keys swings the needle with a spring and filters the list: leaving names slide out, staying names close up (FLIP), entering names slide in, then the slab flips to the first visible project if the active one left.
- **The pills** (top corners, replacing `SiteHeader` on every page; off the homepage they use the site's normal ink and background, and the menu's items link to `/work` and `/#<section>` as the header does today): left, "James Patrick De Mesa", which opens a small menu (Work, Services, Process, About, Contact; anchors on the homepage for now); right, "Ask" (the existing `AskPanel`) and "Start a project" (the existing inquiry form). Pills are filled in the current ink with the background colour as text, at least 44 px tall.
- **Who and what, visible:** a short statement in small mono, bottom right where the prototype's hint was, as the page's `h1`: "James Patrick De Mesa, full-stack software engineer. Systems your business runs on; websites it's found by." *(My call; the owner can reword.)*

### Activating and opening a project

- Hover, keyboard focus and arrow keys make a name active.
- **Screen geometry.** On desktop and tablet the whole list fits the first screen: the name size is the smaller of about 4.4 vw and a height-based size, so nine or ten names fit at 768 px tall. On phones (under 820 px wide) there is no fixed screen and no scroll-inside-scroll: the index section is in normal flow, the slab is sticky at the top of it, the page itself scrolls through the names, and the name nearest the middle of the screen becomes active; a tap opens it. When the list ends, the slab releases and the sections below follow. *(My call after the builder check.)*
- Every name is a real link. **Projects with a case study** link to `/work/<slug>`; on click, the list slides out and the slab moves toward where the case study's hero image sits before the navigation, so the move reads as continuous. *(Builder's call whether this uses the View Transitions API, if Next 16 supports it, or a short choreographed exit.)*
- **Projects without a case study** open in place, as in the prototype: the slab moves left and grows, and a panel with the title, medium, provenance, year, summary and the project's own links comes in on the right, with "/Return" and "Next →" pills. Esc and Return close it and restore focus to the name.

### The rest of the homepage

The index is the first screen; scrolling continues into the existing content (Services, Process, About and Contact). Their copy and components stay; only the drawing-sheet chrome goes (title strips, grid, registration marks), and headings take the index's Archivo wide style with mono labels, on the site's normal background and theme. *(My call after the builder check: a restyle, not a redesign.)* *(My call; the alternative, an index-only homepage with those as their own pages, waits for the drawing-set phase 2 pages to exist.)* The dial belongs to the first screen and scrolls away with it; the pills stay.

### What moves off the homepage

- The live demos (Rowszein sale, Thread & Form style controls), the exploded stack and the phone demo leave the homepage. They move to the Rowszein's Delight and Thread & Form case studies, where the guided tour and full-length preview already went. *(Decided by the owner.)*
- The drawing-set sheet components stay where other pages still use them (the `/work` page) and are deleted where nothing uses them.

### Data

- `Project` gains `index: { bg: string; ink: string }`, the palette the index uses, and optionally `slabBack?: Shot`. Palettes start from the prototype (Rowszein pink, QuickAid blue, Thread & Form cream, Kinetix volt, Nexus near-black...) and are adjusted until each passes 4.5:1 for small text and 3:1 for the outline names.

### Accessibility

- The list is a list of links; the active state follows focus as well as hover. Outline names keep a 1.5 px stroke at the project's ink, so contrast is the palette's.
- The dial is a `radiogroup` with arrow-key support; the needle and ticks are decorative.
- The open panel is a region announced politely; focus moves to Return and back to the name on close.
- Reduced motion: no flip (the face cross-fades), no tilt or float, instant colour, no list choreography.
- Dark mode: the index deliberately keeps each project's own palette in both modes (the colours are the project's, not the site's); the sections below follow the system theme. *(My call.)*

### Performance

- Server-rendered list, statement and first project's slab face (`priority` image, correct `sizes`), so LCP is real content with no script needed. The second face of each slab and other projects' images load after first paint.
- anime.js imported per function (`animate`, `createTimeline`, `stagger`); everything else is CSS. Only `transform` and `opacity` animate, apart from the background colour cross-fade.
- No layout shift: the slab and list have fixed geometry before images arrive.

### Search

- The homepage keeps its `ProfilePage` and `ItemList` structured data; each list item links to its case study or project link. The `h1` names the person and what they build. Metadata description updated to match.

## Testing and verification

- Playwright, `--workers=1` against the production server on port 3001:
  - the list renders every project with its provenance label and links, without JavaScript;
  - hover, focus and arrow keys change the active project, its colours and the slab faces;
  - the dial filters by click, keyboard and drag, with correct counts, and the active project falls back to the first visible;
  - opening a project with a case study navigates; opening one without opens the panel, and Return, Next and Esc work with focus restored;
  - reduced motion and touch (scroll-to-activate);
  - every palette passes the contrast thresholds (computed in the test from the data);
  - no prices anywhere (the existing test).
- The old hero's tests (`homepage.spec.ts`, `stack.spec.ts`, `live-demos.spec.ts`) are rewritten for the index, or move with the demos to the case-study tests; none are deleted without their behaviour being covered or removed.
- Screenshots at 375, 768, 1280 and 1440+ in Chromium, Firefox and WebKit; the CSS 3D slab checked on real iPhone and macOS Safari through the Vercel preview, since Windows WebKit flattens `preserve-3d`.
- Production-build LCP, CLS and script size before and after, and a frame-rate check of the flip under 4× CPU throttle.

## Decided by the owner (2026-12-05)

1. The live demos and the exploded stack leave the homepage and move to the Rowszein's Delight and Thread & Form case studies.
2. PR #8 (the exploded-stack hero) is closed by the owner; everything ships from this branch as one PR, including the drawing-set work it builds on (`/work`, the tour and full-length preview in their case studies).

## Left to the builder

- Exact sizes, tilt angles, shadow, tick spacing, spring constants and stagger timings, within the motion tokens.
- How the slab's faces are cropped (poster `posterFit` is respected).
- Whether the case-study transition uses View Transitions.
