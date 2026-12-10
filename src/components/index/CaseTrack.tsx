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

/** Each chapter rests for the middle of its stretch of scroll, and slides in the stretch between. */
function settle(raw: number, last: number, instant: boolean): number {
  const at = Math.min(Math.floor(raw), last);
  const within = raw - at;
  if (instant) return Math.min(at + (within >= 0.5 ? 1 : 0), last);
  const t = Math.min(Math.max((within - 0.3) / 0.4, 0), 1);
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

/**
 * A case study opened in place beside the slab. From tablet width the index grows by a screen for
 * each chapter and stays pinned, and scrolling down slides the chapters across; on phones, and
 * without JavaScript, they stack. The chapter being read sets the slab's picture.
 */
export const CaseTrack = forwardRef<HTMLButtonElement, Props>(function CaseTrack({ project, pages, next, onReturn, onNext, onChapter }, returnRef) {
  const titleId = `case-${project.slug}`;
  const railRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const last = pages.length - 1;

  useEffect(() => {
    const rail = railRef.current!;
    const index = rail.closest<HTMLElement>('#index')!;
    const chapters = [...rail.querySelectorAll<HTMLElement>('[data-chapter]')];
    const media = window.matchMedia(phoneQuery);
    let shown = -1;
    let frame = 0;
    let observer: IntersectionObserver | null = null;

    const show = (i: number) => {
      if (i === shown) return;
      shown = i;
      setActive(i);
      onChapter(i);
    };
    const span = () => index.offsetHeight - window.innerHeight;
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
      const indexTop = index.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: indexTop + (last ? (span() * i) / last : 0), behavior: 'instant' });
    };
    // The two layouts are very different heights, so crossing between them (a tablet turned, a
    // window resized) would leave the reader somewhere else, even past the index, which closes the
    // study. The chapter being read is put back where it reads.
    const keepReading = (i: number) => {
      if (media.matches) chapters[i].scrollIntoView({ block: 'start', behavior: 'instant' });
      else {
        const indexTop = index.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: indexTop + (last ? (span() * i) / last : 0), behavior: 'instant' });
      }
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
    rail.addEventListener('focusin', onFocus);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      media.removeEventListener('change', watch);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      rail.removeEventListener('focusin', onFocus);
    };
    // onChapter only sets state in the index.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, last]);

  return (
    <section role="region" aria-labelledby={titleId} className={styles.track} data-panel data-case={project.slug} style={{ '--pages': pages.length } as CSSProperties}>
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
      <div className={styles.bar}>
        <button ref={returnRef} type="button" className={styles.pill} onClick={onReturn}>
          <span aria-hidden>/</span>Return
        </button>
        <button type="button" className={styles.pill} onClick={onNext}>
          Next: {next.title} <span aria-hidden>→</span>
        </button>
        <p className={styles.counter} aria-hidden data-counter>
          {String(active + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}
        </p>
      </div>
    </section>
  );
});
