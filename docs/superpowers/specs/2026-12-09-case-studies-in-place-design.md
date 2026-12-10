# Case studies in place — design

## Intent

A case study should feel like the rest of the homepage, not like leaving it. Today a project without a
case study (Page Fishing) opens in place: the list steps aside, the slab moves left, and the details
appear on the right. The owner wants case studies to open the same way, read by scrolling, and then
let the visitor scroll on into the next section of the homepage.

Decisions already made by the owner:

- Chapters slide sideways beside the slab as the visitor scrolls down. After the last chapter,
  scrolling carries on to Services.
- Each case study keeps its address (`/work/sentinel-fs`). Loading it opens the homepage with that
  study already open; opening one from the index puts its address in the bar, and Back closes it.
- Interactive pieces (live demos, the guided tour, the sale trace, the full-length viewer, the
  QuickAid map, the question trace) open full-screen from a last "Try it" chapter; Close returns to
  that chapter.

## Goals

- One look at an open case study says what it is and shows the work.
- Reading it is only scrolling: no new page, no new layout to learn.
- Links already shared, search results, link previews and CV links keep working.

## Non-goals

- No new case studies or new screenshots. The content is the current six studies.
- No change to projects without a case study, the dial, Services, Process, About or Contact.

## Anti-goals

- Scroll that fights the visitor: no snapping that steals the wheel, no chapter they cannot reach
  with the keyboard, nothing that traps them inside the study.
- Copy that says more than the code does. Condensing the write-ups must keep every claim true.

## How it behaves

**Opening (desktop, 820px and up).** Choosing a case study's name runs the same opening as the
project panel: the names step out to the left, the slab moves into its open place, and the first
chapter fades up on the right. The index then becomes taller, with one screen of height per chapter.
While it is on screen the slab and the chapters stay pinned; scrolling down slides the chapters to
the left, one at a time (transform only). Each chapter turns the slab to its own picture, the way
each homepage line does today. A mono counter reads `02 / 06`. After the last chapter the index ends
and the page scrolls on to Services.

**Chapters**, in order:

1. At a glance: name in wide capitals, one sentence, the facts, the three figures, the links.
2. One chapter per screen the study already shows (SentinelFS: Undo, Clean up, Rules), each with its
   caption; the slab shows that screen.
3. How it works: two to four short chapters condensed from today's "How it was built" sections,
   each about 120 words or fewer, with every claim kept as written today.
4. Try it, for studies that have interactive pieces: one button for each, each opening the piece
   full-screen. This chapter also offers Next case study and Return.

**Closing.** Return, Escape or Back closes the study: the chapters fade, the slab returns, the
names step back in, and the page lands at the index where it was.

**Next case study** changes the study in place and its address, from the first chapter.

**Phones (under 820px).** No sideways motion. The chapters stack under the sticky slab, the way the
index already lists names on phones; each chapter turns the slab as it crosses the line below it.

**Keyboard.** Chapters stay in reading order. Tabbing to a link in a chapter that is off to the side
scrolls the page to that chapter. Escape closes. The interactive dialogs trap focus and return it to
the button that opened them.

**Reduced motion.** Chapters change without sliding (they swap at the same scroll points), and the
slab does not tilt.

**Without JavaScript.** `/work/<slug>` renders the study's chapters one under another, so the content
is readable and crawlable.

## Addresses and search

- `/work/<slug>` stays a real page with today's title, description, canonical address, social images
  and structured data (Article, SoftwareSourceCode, BreadcrumbList). It renders the homepage with the
  study open.
- Opening a study from the index uses the History API to show its address without a reload; Back
  closes it.
- The sitemap keeps the six study addresses.

## Approaches considered

1. **Chapters as a scroll-driven sideways track inside the index (chosen).** The index section grows
   by one screen per chapter, its content stays pinned, and scroll position sets the track's offset.
   Native scroll, so the wheel, trackpad, keyboard and scrollbar all just work.
2. **A real horizontal scroller (`overflow-x: auto`) beside the slab.** Simpler code, but a mouse
   wheel scrolls down, not sideways, so a desktop visitor would have to shift-scroll or drag. Rejected.
3. **Wheel capture that turns wheel events into sideways movement.** Feels like scroll-jacking, breaks
   trackpads and the scrollbar, and fights the owner's "when I scroll down it goes to the next
   section". Rejected.

## How it is built (the builder's latitude is noted)

- The homepage becomes a shared component. `/` renders it with no study open; `/work/[slug]` renders
  it with that study open, plus the study's metadata and structured data. The six per-study folders
  are replaced by the one dynamic route; their social images move to it.
- Each study's content moves into data: a list of chapters (id, label, slab picture, content) and its
  interactive launchers. The page components, CaseIntro, Glance, NextCase and the per-study contact
  wording are removed. The homepage's own Contact section serves every study.
- A `CaseTrack` client component in the index renders the chapters, sets the track's offset from
  scroll, publishes the active chapter to the slab, and handles focus scrolling. It reuses
  `openPanel` and `closePanel` for the opening and closing motion.
- The interactive pieces keep their components; each opens in the site's existing dialog panel.
- Builder's latitude: chapter sizing, the counter's position, and the exact wording of the condensed
  chapters, within the honesty rules.

## What is lost, said plainly

- Per-study contact headlines ("Have a chore your computer should do?") go; the homepage Contact
  section takes their place.
- The long write-ups get shorter. Anything cut is still in the code's README files, but not on the site.
- Most of the case-study tests are rewritten.

## Tests

- Opening a study from the index shows chapter 1, puts `/work/<slug>` in the address bar, and Back
  closes it.
- Loading `/work/<slug>` directly renders it open, with the metadata and structured data intact.
- Scrolling moves through every chapter in order, each turning the slab to its picture; after the
  last, Services is reached.
- Tab into a far chapter scrolls it into view; Escape closes and focus returns to the name.
- Each Try it button opens its piece in a dialog; Close returns focus to the button.
- Phones stack the chapters with no sideways scroll at 320–430px.
- Reduced motion: no slide, no tilt. Without JavaScript: all chapters readable.
- The morph from the slab is kept: the slab is the same object throughout, so no page transition is
  needed.
