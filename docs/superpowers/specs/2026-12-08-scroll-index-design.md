# One index, top to bottom: the scroll-driven homepage

Status: approved by the owner · 2026-12-08 · branch `feat/project-index` (same PR as the project index)

## Why

The project index (the homepage's first screen, `2026-12-05-project-index-homepage-design.md`) works. Everything under it does not feel like the same site. In the owner's words, the break comes "the moment the colour drops away and it goes plain, starting from the services". Services, Process and About · Contact sit on the plain wall colour with a mono label, a black heading and tables. The owner wants scrolling to drive the page, so the whole homepage reads as one connected piece, like the scroll-driven portfolios that get shared, but not the generic version of them. They rejected colour-per-section and an element pinned top to bottom as generic on their own.

The owner also finds the three top pills (name, Ask, Start a project) generic. They want the navigation set in the hero's language. And they want a new site icon "designed like a brand, not AI slop".

## The idea

**The hero's rule never stops; only what drives it changes.** In the index, the pointer picks a line: the line fills, the page takes its colours, the slab turns to its screen. Below the index, the scroll picks the line: whichever line crosses the middle of the screen fills, and the page and the slab follow it. On phones the index already works this way (the name crossing a line under the slab becomes active), so this generalises the phone behaviour to every section and every screen size.

The slab leaves the hero and travels with the reader. It is never decoration, because every turn shows the proof for the line being read.

## Goals

- From the index to the footer, the homepage reads as one piece: one type system (giant outlined lines, one filled), one colour rule (the active line sets the page's colours), one object (the slab).
- Every colour change and every slab turn has a visible cause: the line you are on.
- The navigation (wordmark, Ask, Start a project, the menu, a compass) is drawn in the hero's language on every page.
- A new site icon: a solid, custom-drawn "J", brand quality.
- Normal browser scrolling throughout. Fast and accessible to the same bar as the index: LCP < 2.5 s, CLS < 0.1, INP < 200 ms, WCAG 2.2 AA in every palette, full keyboard use, reduced motion respected.

## Non-goals

- Changing the index itself (list, dial filter, slab flip, opening a project in place, the morph into case studies) beyond moving the slab into a page-wide layer.
- Redesigning case-study pages or `/work`. They get only the new navigation and icon.
- New content. Every line, description, step and answer comes from the data files as they are (`services.ts`, `terms.ts`, `site.ts`, the About copy).

## Anti-goals (a failure even if it works)

- Scroll-jacking: smooth-scroll libraries, wheel takeover, pinned scenes that trap the reader, or scroll speed that differs from the browser's.
- Colour or motion without a cause the reader can see.
- Hiding content until it animates in. Without JavaScript, and to screen readers, every section's full text is present and readable.
- Invented artefacts: no fake process screenshots, mock dashboards or code presented as work.
- A generic icon: a letter typed in a stock font on a rounded square.

## Constraints

- Next.js 16 (read `node_modules/next/dist/docs/` before writing code, per `AGENTS.md`), React 19 `ViewTransition` (`Morph`), Tailwind 4, CSS modules, anime.js 4.5, the existing tokens and motion tokens.
- Playwright is the only test runner. The machine is low on RAM: one server on :3001, one browser, `--workers=1`. Never touch ports 5173 or 8000.
- Content rules from earlier specs hold: no prices anywhere, provenance labels stay, no project called client work, Horology excluded, MeetingMode popup only. The full name is always "James Patrick De Mesa".
- Secrets stay server-side and out of git. Any new environment variable goes in `.env.example`.

## Approaches

- **A. An "active line" the page tracks (chosen by the owner).** A band across the middle of the viewport reports which line crosses it. That one value drives the page colours, the slab, the compass needle and the tab icon. Scrolling stays native. Where the browser supports scroll-driven CSS animations, outlined lines fill in progressively as they approach the band; elsewhere they fill when they arrive. Reuses the slab, anime.js and the palette system.
- **B. GSAP ScrollTrigger + smooth scrolling (rejected).** Scrubbed timelines and pinned scenes are what most viral portfolios use, but it adds two libraries beside anime.js, and smooth scrolling takes over the wheel, which is an anti-goal.
- **C. CSS scroll-driven animations only (rejected).** Lightest, but CSS cannot turn the slab, swap its images or change the tab icon, which is the heart of the idea.

## Design

### The active line

- **A line** is any element that can be active: each project name in the index, each service, each process step, About, and Contact. A line carries a palette (`bg`, `ink`) and a slab face.
- **In the index**, the pointer (or, on phones, the existing under-slab band) sets the active line, exactly as now.
- **Below the index**, a horizontal band at the vertical middle of the viewport sets it. Implement this with an `IntersectionObserver` whose root margin collapses to that band. When no line crosses the band (in a gap), the last active line stays. Scrolling back into the index restores the index's own active project.
- **One source of truth.** A client-side homepage context holds the active line. Index, sections, slab, compass and favicon read from it. The index keeps its own state for its own lines, hover, filter and open panel, and publishes its active project into the context while it is on screen.
- **Colour.** The page's `--page-bg` and `--page-ink` follow the active line with the index's existing 450 ms cross-fade, so sections never paint their own background. With reduced motion the swap is instant.
- **Fill.** Inactive lines are outlined (`-webkit-text-stroke` in the current ink, as in the index); the active line is solid. Progressive enhancement: inside `@supports (animation-timeline: view())`, lines fill in progressively over the last stretch before the band, using a view timeline and animating only a mask or opacity layer, never layout. Without support, the fill switches on arrival (the 200 ms component duration).
- **Details.** Each line's supporting text (description, step note, answers, About copy) is always in the DOM and always readable. When the line is inactive it is shown at reduced emphasis (opacity, not hidden); when active it is at full strength. No `display: none`, no `aria-hidden`.

### The slab travels

- On desktop and tablet (≥ 820 px, the index's existing breakpoint), the homepage becomes a two-column grid. Content sits on the left, about seven of twelve columns. On the right, a sticky column holds the one slab, `position: sticky; top: 0; height: 100svh`, centred vertically. The index's list and dial keep their positions. The slab element is the same `Slab` component, lifted out of `ProjectIndex` into this page-wide layer, so its flip queue, tilt, morph name and open-in-place pose still work.
- When the active line changes, the slab turns to that line's face with the existing flip: direction by order, latest wins, reduced motion cross-fades.
- **Phones (< 820 px):** the slab is a smaller card pinned at the top of the screen (sticky, about 38 % of the viewport height including its margin), and the lines scroll under it. The band sits just below the card, as the phone index does now. At Contact the card is hidden and the project-type choices appear inline in the flow (see Contact).
- The slab's turn-over button stays for index projects that have a back face, and for services (the face shows the service's second example).

### Section by section

**Index (unchanged).** The project lines, the dial filter and opening in place behave as today. The statement `h1` stays.

**Services.**
- Section label and `h2` "What I build" stay, set in the line language: the label in mono, the `h2` in the wide face, small.
- Each of the four services is a line (`h3`, wide face, outlined/filled). Beside or under the active line, in mono: the description, the stretch of the stack it covers (the existing "Covers Data → Interface" line from `span`), and its two example projects as links.
- **Palette and face:** each service names a lead project, and the line takes that project's index palette and poster. My call for the leads, to avoid two consecutive lines in the same colour: applications → Rowszein's Delight; backend → Portfolio and CMS; WordPress → Kinetix Athletics; websites → Valence Capital. Add a `lead` field to `Service` (a slug from its `examples`). Turning the slab over shows the other example.

**Process.**
- The five steps (`phases`) are lines: "Short call", "Fixed price", "Build", "Launch", "30 days of fixes". The note and any payment appear in mono beside the active step.
- **Palette:** a designed sequence of five stops that steps from the light end toward the dark of the closing section, so scrolling the process walks the page into Contact's darkness. Each stop must pass AA for text (4.5:1) and for outlines as UI (3:1); ink flips from dark to light at the midpoint. *(My call: the builder designs the five values and tests their contrast.)*
- **Slab face:** there is no honest screenshot of a call or a price agreement, so process faces are typographic. The face is the step's number in the wide face, very large, its title, and the payment line if there is one, set on the slab in the step's palette. *(My call. It replaces my earlier suggestion of case-study screens, which would have implied artefacts that do not exist.)*
- **FAQ:** the three questions follow the steps in a quieter form: `h3` in the semi-wide face with answers always visible, in the last step's palette. They are not lines and do not change the active line.

**About.**
- The line "About me" (`h2` stays `about-title`). The About copy and the availability line sit under it, always visible.
- **Palette:** the dark end, the same as Contact's, so About and Contact read as the page's closing stretch. The closing stretch is **always dark, with fixed values, in both colour schemes**, like the project palettes (which already ignore the scheme). It does not use the `--inverse-*` tokens, which flip to light in dark mode. One process ramp, one graph treatment.
- **Slab face: the owner's GitHub contribution graph** for the last year: the grid of squares in GitHub's own greens on the dark face, the total count ("N contributions in the last year"), and a link to `github.com/SaucesCode`. No photo, no code.
- **The count matches the public profile.** The graph and total show exactly what `github.com/SaucesCode` shows to a signed-out visitor, never private contributions the profile does not display. Query so the owner's own token cannot widen it: count only public contributions, plus restricted ones only if the profile itself shows them, and test the wording against a mocked response.
- **Data:** fetched on the server from GitHub's GraphQL API (`contributionsCollection.contributionCalendar`) with a token in a new `GITHUB_TOKEN` variable (fine-grained, no repository access, public data only). The owner sets this token in Vercel; until then the link card ships. Cache it and revalidate about once a day using the Next 16 caching API (read the docs first). If GitHub fails on a revalidation, keep serving the last good graph. If there has never been a successful fetch (no token, or GitHub down at first build), the face shows the GitHub link card without a graph. It never shows an empty grid or invented squares. Render the grid as SVG or plain elements on the server, never as an image from a third-party service.

**Contact.**
- The last line, "Have something to build?". When it fills, the page is at its darkest and the slab turns one final time. **Its face is the form's first question** (decided by the owner, 2026-12-08): "What do you need?" with the project types from `needs` in `src/lib/inquiry/rules.ts`, set large on the slab as buttons.
- Choosing one opens the existing inquiry dialog with that type already chosen, focus on the next field. The full form (all fields, validation, sending, states, saved draft) stays in `InquiryPanel`; there is one form and it is never on the slab. `openInquiry` gains an optional `need` (set on the draft only when the draft has no type yet, so a visitor's earlier choice is never overwritten).
- Why: the whole form does not fit a 16:10 face (about 446 × 279 px at 1440), and keeping typing out of a face that can turn away means no input is ever lost by scrolling.
- Once the turn lands the face is flat (no residual rotation) and the tilt pauses, so the buttons render crisply and hit-test exactly. The buttons are in the tab order only while the face is showing; keyboard order goes from the "Have something to build?" copy to the choices.
- Phones: the slab card is hidden at Contact, and the same choices render inline under the line.
- The email link, copy-email button, LinkedIn/GitHub links and the colophon footer stay below.

### Navigation

**Top bar (every page).**
- **Left:** the wordmark "JAMES PATRICK DE MESA" in Archivo at full width (`wdth` 125), weight 900, small (about 15–17 px), solid in the current ink. No capsule. It is a button that opens the menu.
- **Right:** "Ask" and "Start a project" as mono uppercase text links, each with a short rule beside it that fills in on hover and focus. On the homepage they take the active line's ink; elsewhere, the site's ink. Each is at least 44 × 44 px as a target. They open the existing Ask panel and the inquiry dialog.
- The bar has no background of its own. Wherever the content under it could collide (case studies, `/work`), it gets a background in the page colour once the page scrolls.

**The menu.**
- A full-screen overlay that is itself an index: Work, Services, Process, About, Contact (plus Home off the homepage) as giant outlined lines. The line under the pointer or keyboard focus fills, and the overlay takes that destination's palette: Work takes the index's active project, Services the first service's lead, Process its first stop, About and Contact the closing dark.
- It is a modal: focus is trapped, Escape and a Close control dismiss it, and focus returns to the wordmark. Opening and closing are 300 ms opacity and transform transitions, instant with reduced motion.
- Links: on the homepage, the anchors (`#index`, `#services`, …); elsewhere, `/work` and `/#…`, as the pills do now.

**The compass (homepage, ≥ 820 px).**
- When the index's dial scrolls out of view, a small version of it enters the bottom-left corner. It scales and moves in from the dial's direction, 300 ms ease-out. Its ticks are the five sections: Work, Services, Process, About, Contact. The needle swings (the dial's spring) to the section that holds the active line.
- Clicking a tick scrolls to that section. It is a navigation list of links with `aria-current="location"` on the current one, drawn as a dial. It leaves the screen when the index's dial is back in view.
- Hidden on phones; the menu covers navigation there.

### The icon

- A solid, custom-drawn "J": heavy, wide, with the terminal cut at the slab's tilt angle so the mark belongs to this site. It is knocked out of a square (the counter shows the background). It is drawn on a pixel grid so it stays crisp at 16 px, and checked at 16, 32, 180 (Apple touch) and 512 px.
- **Static versions** in the site's dark ink: `src/app/icon.svg`, plus a PNG `apple-icon` and the sizes Next's metadata files need. Social images are unchanged.
- **Live tab icon:** on the homepage, the `<link rel="icon">` is updated with an SVG data URL in the active line's `bg` and `ink` (throttled, only when the palette changes). Browsers that don't update favicons live simply keep the static one.

### Motion summary (tokens from `globals.css`)

| What | Duration | Easing | Reduced motion |
|---|---|---|---|
| Page colour change | 450 ms | in-out | instant |
| Slab turn | 600 ms (existing) | outExpo | cross-fade (existing) |
| Line fill (fallback) | 200 ms | out | instant |
| Line fill (view timeline) | scroll-linked | linear in scroll | off (fills on arrival) |
| Compass enter/leave | 300 ms | out / in | fade |
| Compass needle | spring (existing) | spring | jump |
| Menu open/close | 300 ms | out / in | instant |

Animate transform and opacity only, plus the colour cross-fade the index already uses. Nothing blocks input. No layout shift: the slab column and phone card reserve their space from first paint.

### Without JavaScript

Every section renders its full content in reading order, with lines in their filled style and details at full strength. The slab shows the index's first project. The menu falls back to a plain list of links (as the pills' menu does today), and the compass is absent.

### Accessibility

- Headings stay in order: `h1` statement, `h2` per section, `h3` per service, step and question.
- The active line is visual emphasis only. Nothing is announced on scroll and nothing becomes unreachable.
- Every palette (project, service lead, five process stops, closing dark) passes 4.5:1 for text and 3:1 for outlines and controls. This is tested.
- The slab stays `aria-hidden` except the Contact face, whose choices are a labelled group of real buttons ("What do you need?"), in the tab order only while it is showing. On phones the inline choices are the ones in the tab order.

## Testing (Playwright)

- Scrolling each line to the band sets the page colours to that line's palette and the slab's `data-shown` to its face, for services, steps, About and Contact, at 1440 × 900 and 390 × 844.
- Scrolling back into the index restores the index's active project.
- Gaps keep the last active line.
- Reduced motion: colours and faces swap with no animation.
- No JavaScript: all copy present, headings in order, the form reachable via the existing `mailto:`/`?inquiry` fallback.
- Contrast for every palette, including the five process stops.
- The menu: opens from the wordmark, traps focus, Escape closes and restores focus, the links land on the right sections, the overlay takes the destination's palette.
- The compass appears only after the dial leaves, marks the current section, its links scroll, and it is absent on phones.
- The tab icon's `href` changes with the active line on the homepage. `icon.svg` and `apple-icon` are served.
- GitHub face: the graph renders from a mocked GraphQL response (the test server already uses local mock ports); with no token it shows the link card; with a failing API it shows the last good graph.
- The Contact face: each choice opens the inquiry dialog with that type selected and focus on the next field; an existing draft type is not overwritten; the choices are unreachable while another face shows. The same with the inline choices on phones. The existing inquiry suite stays green.
- Existing suites stay green: index, open-in-place, morph, case studies, homepage structure and SEO, Ask, inquiry.

## Left to the builder

- Exact sizes of lines in each section, the left column width per breakpoint, and the phone card's height within the stated bounds.
- The five process palette values, within the contrast rules.
- The drawing of the "J", within the rules above. Show the owner the mark at real sizes before wiring it in.
- The caching mechanism for the GitHub data, per the Next 16 docs.

## Calls I made (for the owner to check)

1. Service lead projects: Rowszein's Delight, Portfolio and CMS, Kinetix Athletics, Valence Capital.
2. Process steps step the page from light toward Contact's dark, and their slab faces are typographic, not screenshots (no honest screenshot exists).
3. About and Contact share the dark palette; About's face is the GitHub graph in GitHub's greens.
4. The FAQ stays as quiet always-open questions under the steps, not lines.
5. The compass lives in the bottom-left corner, desktop and tablet only.
6. The wordmark opens the menu; there is no separate menu button.
7. The live tab icon updates only on the homepage.
8. About and Contact stay dark in both colour schemes, with fixed values rather than the inverse tokens.
9. The GitHub graph and count match what the public profile shows a signed-out visitor.
10. Services keep their "Covers Data → Interface" line.
