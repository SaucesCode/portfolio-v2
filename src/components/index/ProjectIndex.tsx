'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { projects } from '@/data/projects';
import { activeAfterFilter, dialCounts, sideOf, visibleProjects, type DialFilter } from '@/lib/project-index';
import { indexLine } from '@/lib/scroll-index/lines';
import { bandMargin, usePublishIndex } from '../home/ActiveLine';
import { Dial } from './Dial';
import { metaOf } from './faces';
import { closePanel, openPanel, prefersReducedMotion, refreshPanel, reorderRows, type PanelParts } from './motion';
import { ProjectPanel } from './ProjectPanel';
import styles from './ProjectIndex.module.css';

const counts = dialCounts(projects);
const phoneQuery = '(max-width: 819.98px)';

/** The project a visitor left the index for, so coming back to the homepage returns to it. */
const LEFT_KEY = 'index:left';

/** Storage can be blocked by privacy settings; the index then simply starts at the first project. */
function remember(slug: string) {
  try {
    sessionStorage.setItem(LEFT_KEY, slug);
  } catch {
    // Nothing to keep; see above.
  }
}

function recall(): string | null {
  try {
    const slug = sessionStorage.getItem(LEFT_KEY);
    return projects.some((p) => p.slug === slug) ? slug : null;
  } catch {
    return null;
  }
}

const noSubscription = () => () => {};

/**
 * The homepage's first screen: every project's name, set very large. The active one is filled,
 * the page takes its colours, and the slab (in the page's layer) shows its screens. The dial narrows the list.
 */
export function ProjectIndex() {
  // The server and the first paint start at the first project; in the browser the index starts at the
  // project the visitor last left it for in this tab, until they point at another.
  const left = useSyncExternalStore(noSubscription, recall, () => null);
  const [chosen, setChosen] = useState<string | null>(null);
  const activeSlug = chosen ?? left ?? projects[0].slug;
  const [filter, setFilter] = useState<DialFilter>('all');
  // The dial answers at once; the list follows when its rows have moved out of the way.
  const [dialFilter, setDialFilter] = useState<DialFilter>('all');
  const reorder = useRef({ busy: false, latest: 'all' as DialFilter, listed: 'all' as DialFilter });
  // A project without a case study opens in place; this is its slug while it is open.
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const opened = useRef<{ slug: string | null; closing: boolean }>({ slug: null, closing: false });
  const returnRef = useRef<HTMLButtonElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLHeadingElement>(null);
  const [atBand, setAtBand] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const active = projects.find((p) => p.slug === activeSlug)!;
  const visible = new Set(visibleProjects(projects, filter).map((p) => p.slug));

  const activate = (slug: string) => setChosen(slug);

  const changeFilter = async (next: DialFilter) => {
    setDialFilter(next);
    const run = reorder.current;
    run.latest = next;
    if (run.busy) return;
    run.busy = true;
    while (run.listed !== run.latest) {
      const target = run.latest;
      const keep = (li: HTMLElement) => target === 'all' || li.dataset.side === target;
      const list = listRef.current!;
      const leaving = [...list.querySelectorAll<HTMLElement>(':scope > li:not([hidden])')].filter((li) => !keep(li));
      await reorderRows(list, leaving, () =>
        flushSync(() => {
          setFilter(target);
          setChosen((current) => activeAfterFilter(projects, target, current ?? recall() ?? projects[0].slug));
        }),
      );
      run.listed = target;
    }
    run.busy = false;
  };

  // While the index crosses the band, its active project is the page's line.
  useEffect(() => {
    const root = rootRef.current!;
    const media = window.matchMedia(phoneQuery);
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(([entry]) => setAtBand(entry.isIntersecting), { rootMargin: bandMargin(media.matches) });
      observer.observe(root);
    };
    watch();
    media.addEventListener('change', watch);
    return () => {
      media.removeEventListener('change', watch);
      observer?.disconnect();
    };
  }, []);

  usePublishIndex(indexLine(active), openSlug !== null, atBand);

  // On phones there is nothing to hover: the name crossing a line just below the slab becomes active.
  useEffect(() => {
    const media = window.matchMedia(phoneQuery);
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      observer = null;
      if (!media.matches || !listRef.current) return;
      observer = new IntersectionObserver(
        (entries) => {
          const hit = entries.find((e) => e.isIntersecting);
          const slug = (hit?.target as HTMLElement | undefined)?.dataset.slug;
          if (slug) activate(slug);
        },
        { rootMargin: '-62% 0px -38% 0px' },
      );
      listRef.current.querySelectorAll('li').forEach((li) => observer!.observe(li));
    };
    watch();
    media.addEventListener('change', watch);
    return () => {
      media.removeEventListener('change', watch);
      observer?.disconnect();
    };
  }, []);

  const panelParts = (): PanelParts => {
    const root = rootRef.current!;
    return {
      rows: [...listRef.current!.querySelectorAll<HTMLElement>(':scope > li:not([hidden])')],
      stage: document.querySelector<HTMLElement>('[data-slab] [data-stage]')!,
      quiet: [dialRef.current!, statementRef.current!, document.querySelector<HTMLElement>('[data-slab-foot]')!],
      panel: root.querySelector<HTMLElement>('[data-panel]')!,
    };
  };

  const openProject = (slug: string) => {
    activate(slug);
    setOpenSlug(slug);
  };

  /** Closes the open project; focus goes back to its name unless the reader has scrolled away from the index. */
  const closeProject = async (restoreFocus = true) => {
    const state = opened.current;
    if (!state.slug || state.closing) return;
    state.closing = true;
    const slug = state.slug;
    await closePanel(panelParts());
    flushSync(() => setOpenSlug(null));
    state.closing = false;
    if (restoreFocus) listRef.current?.querySelector<HTMLElement>(`li[data-slug="${slug}"] a`)?.focus();
  };

  // Scrolling the index away closes an open project, so the slab never shows another line beside its details.
  useEffect(() => {
    if (!atBand) void closeProject(false);
    // closeProject reads its state from refs, so a stale copy behaves the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atBand]);

  const nextProject = () => {
    const candidates = visibleProjects(projects, filter).filter((p) => !p.caseStudy);
    const at = candidates.findIndex((p) => p.slug === openSlug);
    openProject(candidates[(at + 1) % candidates.length].slug);
  };

  const rememberLeaving = (event: MouseEvent<HTMLUListElement>) => {
    const slug = (event.target as Element).closest<HTMLElement>('li[data-slug]')?.dataset.slug;
    if (slug && (event.target as Element).closest('a') && projects.find((p) => p.slug === slug)?.caseStudy) remember(slug);
  };

  // Opening runs before the panel is first painted, so its parts never flash in and then hide.
  useLayoutEffect(() => {
    const previous = opened.current.slug;
    opened.current.slug = openSlug;
    if (!openSlug || previous === openSlug) return;
    const parts = panelParts();
    if (previous) return refreshPanel(parts.panel);
    void openPanel(parts);
    returnRef.current?.focus({ preventScroll: true });
    if (!window.matchMedia(phoneQuery).matches) return;
    // On phones the panel takes the list's place, just under the sticky slab.
    const band = document.querySelector('[data-stage-layer]')!.getBoundingClientRect().height;
    const top = parts.panel.getBoundingClientRect().top + window.scrollY - band - 16;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [openSlug]);

  useEffect(() => {
    if (!openSlug) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      void closeProject();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // closeProject reads its state from refs, so a stale copy behaves the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSlug]);

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = [...listRef.current!.querySelectorAll<HTMLAnchorElement>('li:not([hidden]) a')];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (at === -1) return;
    event.preventDefault();
    links[(at + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  };

  return (
    <section
      ref={rootRef}
      id="index"
      aria-labelledby="index-title"
      className={styles.index}
      data-active={activeSlug}
      data-filter={filter}
      data-open={openSlug ?? undefined}
    >
      <h1 ref={statementRef} id="index-title" className={styles.statement}>
        James Patrick De Mesa, full-stack software engineer. Systems your business runs on; websites it’s found by.
      </h1>

      <ul ref={listRef} aria-label="Projects" className={styles.list} onKeyDown={onListKey} onClick={rememberLeaving} inert={openSlug !== null}>
        {projects.map((project, i) => {
          const current = project.slug === activeSlug;
          const shared = {
            className: styles.name,
            'aria-current': current || undefined,
            onPointerEnter: (event: React.PointerEvent) => event.pointerType === 'mouse' && activate(project.slug),
            onFocus: () => activate(project.slug),
          };
          return (
            <li key={project.slug} data-slug={project.slug} data-side={sideOf(project)} hidden={!visible.has(project.slug)} className={styles.row}>
              {project.caseStudy ? (
                <Link href={project.caseStudy} {...shared}>
                  {project.title}
                </Link>
              ) : (
                <a
                  href={`/work#work-${project.slug}`}
                  data-opens-panel
                  {...shared}
                  onClick={(event) => {
                    event.preventDefault();
                    openProject(project.slug);
                  }}
                >
                  {project.title}
                </a>
              )}
              <span className={styles.metaAnchor}>
                <span className={styles.meta} data-meta>
                  {metaOf(project, i)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <div ref={dialRef} className={styles.dial} inert={openSlug !== null}>
        <Dial filter={dialFilter} counts={counts} onChange={(next) => void changeFilter(next)} />
      </div>

      {openSlug && (
        <ProjectPanel
          ref={returnRef}
          project={projects.find((p) => p.slug === openSlug)!}
          onReturn={() => void closeProject()}
          onNext={nextProject}
        />
      )}

    </section>
  );
}
