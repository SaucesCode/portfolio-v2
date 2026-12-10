'use client';

import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { CaseContent, ChapterFace } from '@/cases/types';
import type { Project } from '@/data/projects';
import { ExternalLink } from '../ExternalLink';
import { FullNotes } from './FullNotes';
import { prefersReducedMotion } from './motion';
import styles from './CaseTrack.module.css';

const phoneQuery = '(max-width: 819.98px)';

interface Page {
  id: string;
  title: string;
  face: ChapterFace;
  body: ReactNode;
  notes?: ReactNode;
}

/** The study as the visitor reads it: at a glance, the figures, its own chapters, then Try it. */
export function casePages(project: Project, content: CaseContent, tryIt: ReactNode): Page[] {
  const pages: Page[] = [];
  let face = content.hero;
  const add = (id: string, title: string, body: ReactNode, own?: ChapterFace, notes?: ReactNode) => {
    face = own ?? face;
    pages.push({ id, title, face, body, notes });
  };
  add('glance', 'At a glance', <Glance project={project} content={content} />, content.hero);
  add('figures', 'In three figures', <Figures content={content} />);
  for (const chapter of content.chapters) add(chapter.id, chapter.title, chapter.body, chapter.face, chapter.notes);
  if (content.tryIt?.length) add('try-it', 'Try it', tryIt);
  return pages;
}

function Glance({ project, content }: { project: Project; content: CaseContent }) {
  return (
    <>
      <p className={styles.kicker}>
        Case study · {content.kind} · {project.year}
      </p>
      <p className={styles.lede}>{content.lede}</p>
      <dl className={styles.facts}>
        {content.facts.map((fact) => (
          <div key={fact.term}>
            <dt>{fact.term}</dt>
            <dd>{fact.detail}</dd>
          </div>
        ))}
      </dl>
      <ul className={styles.links}>
        {project.links.map((link) => (
          <li key={link.href}>
            <ExternalLink href={link.href}>{link.label}</ExternalLink>
          </li>
        ))}
      </ul>
      {content.hero.badge && <p className={styles.note}>Screens show {content.hero.badge.toLowerCase()}.</p>}
    </>
  );
}

function Figures({ content }: { content: CaseContent }) {
  return (
    <dl className={styles.proof} aria-label="At a glance">
      {content.proof.map((point) => (
        <div key={point.figure}>
          <dt>{point.figure}</dt>
          <dd>{point.label}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Each chapter rests briefly at either end of its stretch of scroll and slides through the rest, so
 * the first turn of the wheel already moves it.
 */
function settle(raw: number, last: number, instant: boolean): number {
  const at = Math.min(Math.floor(raw), last);
  const within = raw - at;
  if (instant) return Math.min(at + (within >= 0.5 ? 1 : 0), last);
  const t = Math.min(Math.max((within - 0.15) / 0.7, 0), 1);
  const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  return Math.min(at + eased, last);
}

interface Props {
  project: Project;
  pages: Page[];
  next: Project;
  onReturn: () => void;
  onNext: () => void;
  onChapter: (index: number) => void;
}

/** Whether something under the pointer scrolls sideways itself, so a sideways wheel belongs to it. */
function scrollsSideways(from: Element, within: Element): boolean {
  for (let el: Element | null = from; el && el !== within; el = el.parentElement) {
    const { overflowX } = getComputedStyle(el);
    if ((overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

/** Where focus or a key belongs to something else that reads the arrow keys or is being typed in. */
const ownsArrows = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="radiogroup"], [role="tablist"], [role="listbox"], [role="menu"], dialog';

/**
 * A case study opened in place beside the slab. From tablet width the index grows by part of a
 * screen for each chapter and stays pinned, and scrolling down slides the chapters across; so do a
 * sideways swipe or wheel, the arrow keys and the bar's arrows. On phones, and without JavaScript,
 * the chapters stack. The chapter being read sets the slab's picture.
 */
export const CaseTrack = forwardRef<HTMLButtonElement, Props>(function CaseTrack({ project, pages, next, onReturn, onNext, onChapter }, returnRef) {
  const titleId = `case-${project.slug}`;
  const railRef = useRef<HTMLDivElement>(null);
  const goTo = useRef<(i: number) => void>(() => {});
  const [active, setActive] = useState(0);
  // Until the reader first moves on, the next-chapter button says how to read on.
  const [moved, setMoved] = useState(false);
  const last = pages.length - 1;
  const hinting = !moved && active === 0 && last > 0;

  useEffect(() => {
    const rail = railRef.current!;
    const track = rail.closest<HTMLElement>('[data-panel]')!;
    const viewport = rail.parentElement!;
    const index = rail.closest<HTMLElement>('#index')!;
    const chapters = [...rail.querySelectorAll<HTMLElement>('[data-chapter]')];
    const media = window.matchMedia(phoneQuery);
    let shown = -1;
    let frame = 0;
    let observer: IntersectionObserver | null = null;
    // The chapter last asked for, so quick presses keep counting from it while the page scrolls.
    let aim = { to: 0, at: 0 };
    let swipe: { x: number; y: number; from: number } | null = null;

    const show = (i: number) => {
      if (i === shown) return;
      shown = i;
      setActive(i);
      if (i > 0) setMoved(true);
      onChapter(i);
    };
    const span = () => index.offsetHeight - window.innerHeight;
    /** The page's scroll position where chapter `i` rests, from tablet width. */
    const restsAt = (i: number) => index.getBoundingClientRect().top + window.scrollY + (last ? (span() * i) / last : 0);
    const from = () => (performance.now() - aim.at < 700 ? aim.to : shown);
    goTo.current = (i: number) => {
      const to = Math.min(Math.max(i, 0), last);
      aim = { to, at: performance.now() };
      const behavior = prefersReducedMotion() ? 'instant' : 'smooth';
      if (media.matches) chapters[to].scrollIntoView({ block: 'start', behavior });
      else window.scrollTo({ top: restsAt(to), behavior });
    };
    const update = () => {
      if (media.matches) return;
      const top = index.getBoundingClientRect().top;
      const raw = (Math.min(Math.max(-top / Math.max(span(), 1), 0), 1)) * last;
      const offset = settle(raw, last, prefersReducedMotion());
      rail.style.transform = `translate3d(${(-offset * 100).toFixed(3)}%, 0, 0)`;
      show(Math.round(offset));
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    // Tabbing to a link in a chapter that is off to the side scrolls the page to that chapter.
    const onFocus = (event: FocusEvent) => {
      const i = chapters.indexOf((event.target as Element).closest<HTMLElement>('[data-chapter]')!);
      if (i < 0) return;
      if (media.matches) return show(i);
      window.scrollTo({ top: restsAt(i), behavior: 'instant' });
    };
    // A sideways wheel or trackpad swipe (Shift and the wheel, in some browsers) moves the chapters
    // as far as the same distance down would, unless what is under the pointer scrolls sideways.
    const onWheel = (event: WheelEvent) => {
      if (media.matches || !last) return;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0;
      if (!sideways || scrollsSideways(event.target as Element, track)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      window.scrollBy({ top: (sideways * unit * span()) / last / Math.max(viewport.clientWidth, 1), behavior: 'instant' });
    };
    // On a touch screen at tablet width a sideways swipe turns one chapter; up and down scroll as ever.
    const onPointerDown = (event: PointerEvent) => {
      swipe = event.pointerType === 'touch' && !media.matches ? { x: event.clientX, y: event.clientY, from: from() } : null;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!swipe) return;
      const dx = event.clientX - swipe.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - swipe.y) * 1.5) goTo.current(swipe.from + (dx < 0 ? 1 : -1));
      swipe = null;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (media.matches || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if ((event.target as Element).closest?.(ownsArrows) || document.querySelector('dialog[open]')) return;
      // Only while the study holds the screen.
      const { top, bottom } = index.getBoundingClientRect();
      if (top > 1 || bottom < window.innerHeight - 1) return;
      event.preventDefault();
      goTo.current(from() + (event.key === 'ArrowRight' ? 1 : -1));
    };
    // The two layouts are very different heights, so crossing between them (a tablet turned, a
    // window resized) would leave the reader somewhere else, even past the index, which closes the
    // study. The chapter being read is put back where it reads.
    const keepReading = (i: number) => {
      if (media.matches) chapters[i].scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo({ top: restsAt(i), behavior: 'instant' });
    };
    const watch = (event?: MediaQueryListEvent) => {
      observer?.disconnect();
      observer = null;
      if (event && shown >= 0) keepReading(shown);
      if (!media.matches) {
        update();
        return;
      }
      rail.style.removeProperty('transform');
      observer = new IntersectionObserver(
        (entries) => {
          const hit = entries.find((e) => e.isIntersecting);
          if (hit) show(chapters.indexOf(hit.target as HTMLElement));
        },
        { rootMargin: '-62% 0px -38% 0px' },
      );
      chapters.forEach((chapter) => observer!.observe(chapter));
    };

    watch();
    media.addEventListener('change', watch);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('keydown', onKey);
    rail.addEventListener('focusin', onFocus);
    track.addEventListener('wheel', onWheel, { passive: false });
    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('pointerup', onPointerUp);
    viewport.addEventListener('pointercancel', onPointerUp);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      media.removeEventListener('change', watch);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('keydown', onKey);
      rail.removeEventListener('focusin', onFocus);
      track.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('pointerdown', onPointerDown);
      viewport.removeEventListener('pointerup', onPointerUp);
      viewport.removeEventListener('pointercancel', onPointerUp);
    };
    // onChapter only sets state in the index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, last]);

  return (
    <section role="region" aria-labelledby={titleId} className={styles.track} data-panel data-case={project.slug} data-reading={pages[active].id} style={{ '--pages': pages.length } as CSSProperties}>
      <div className={styles.viewport}>
        <div ref={railRef} className={styles.rail}>
          {pages.map((page, i) => (
            <article key={page.id} id={`${project.slug}-${page.id}`} className={styles.chapter} data-chapter={page.id} aria-labelledby={i === 0 ? titleId : `${titleId}-${page.id}`}>
              {i === 0 ? (
                <h2 id={titleId} className={styles.title}>
                  {project.title}
                </h2>
              ) : (
                <h3 id={`${titleId}-${page.id}`} className={styles.chapterTitle}>
                  <span className={styles.number} aria-hidden>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {page.title}
                </h3>
              )}
              <div className={styles.body}>
                {page.body}
                {page.notes && <FullNotes title={page.title}>{page.notes}</FullNotes>}
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className={styles.bar} data-bar>
        <button ref={returnRef} type="button" className={styles.pill} onClick={onReturn}>
          <span aria-hidden>/</span>Return
        </button>
        <button type="button" className={styles.pill} onClick={onNext} aria-label={`Next study: ${next.title}`}>
          Next study<span className={styles.nextTitle}>: {next.title}</span> <span aria-hidden>→</span>
        </button>
        <div className={styles.steps}>
          <p className={styles.counter} aria-hidden data-counter>
            {String(active + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
          </p>
          {!hinting && (
            <button
              type="button"
              className={styles.step}
              disabled={active === 0}
              aria-label={active > 0 ? `Previous chapter: ${pages[active - 1].title}` : 'Previous chapter'}
              onClick={() => goTo.current(active - 1)}
            >
              <span aria-hidden>←</span>
            </button>
          )}
          <button
            type="button"
            className={styles.step}
            data-hint={hinting || undefined}
            disabled={active === last}
            aria-label={hinting ? undefined : active < last ? `Next chapter: ${pages[active + 1].title}` : 'Next chapter'}
            onClick={() => goTo.current(active + 1)}
          >
            {hinting ? (
              <>
                Scroll or swipe<span className="sr-only"> to read on. Next chapter: {pages[1].title}</span>
                <span className={styles.arrow} aria-hidden>
                  →
                </span>
              </>
            ) : (
              <span aria-hidden>→</span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
});
