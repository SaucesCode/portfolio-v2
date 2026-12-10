'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import type { CaseContent } from '@/cases/types';
import { caseStudies, projects, type Project } from '@/data/projects';
import { activeAfterFilter, dialCounts, sideOf, visibleProjects, type DialFilter } from '@/lib/project-index';
import { indexLine, type Line } from '@/lib/scroll-index/lines';
import { bandMargin, usePublishIndex } from '../home/ActiveLine';
import { CaseTrack, casePages } from './CaseTrack';
import { Dial } from './Dial';
import { metaOf } from './faces';
import { closePanel, openPanel, prefersReducedMotion, refreshPanel, reorderRows, type PanelParts } from './motion';
import { ProjectPanel } from './ProjectPanel';
import { TryItLaunchers } from './TryIt';
import styles from './ProjectIndex.module.css';

const counts = dialCounts(projects);
const phoneQuery = '(max-width: 819.98px)';

/** The slug in a case study's address, /work/<slug>. */
const caseInPath = (path: string) => /^\/work\/([^/]+)\/?$/.exec(path)?.[1] ?? null;

/** While a case study is read, its line is the chapter: the page keeps its colours, the slab shows the chapter's picture. */
function chapterLine(project: Project, chapter: number, face: CaseContent['hero']): Line {
  return {
    key: `case:${project.slug}:${chapter}`,
    section: 'index',
    order: projects.indexOf(project) + chapter / 100,
    palette: project.index,
    face: { kind: 'shot', slug: project.slug, shot: face.shot, alt: face.alt, fit: face.fit },
  };
}

interface Props {
  /** Every case study, opened in place beside the slab. */
  cases: Record<string, CaseContent>;
  /** The case study whose address this is, open from the first paint. */
  initialCase?: string;
}

/**
 * The homepage's first screen: every project's name, set very large. The active one is filled,
 * the page takes its colours, and the slab (in the page's layer) shows its screens. The dial narrows the list.
 */
export function ProjectIndex({ cases, initialCase }: Props) {
  // The index starts at the first project, or at the case study whose address this is.
  const [chosen, setChosen] = useState<string | null>(initialCase ?? null);
  const activeSlug = chosen ?? projects[0].slug;
  const [filter, setFilter] = useState<DialFilter>('all');
  // The dial answers at once; the list follows when its rows have moved out of the way.
  const [dialFilter, setDialFilter] = useState<DialFilter>('all');
  const reorder = useRef({ busy: false, latest: 'all' as DialFilter, listed: 'all' as DialFilter });
  // A project opens in place; this is its slug while it is open. A case study is open from the first
  // paint when the page is its address.
  const [openSlug, setOpenSlug] = useState<string | null>(initialCase ?? null);
  // Opened from the address: shown at once, without the opening motion.
  const openedFromAddress = useRef(Boolean(initialCase));
  const [chapter, setChapter] = useState(0);
  // Whether this page put the open case study's address in the history, so Return can go back to it.
  const pushed = useRef(false);
  const pathname = usePathname();
  const opened = useRef<{ slug: string | null; closing: boolean }>({ slug: null, closing: false });
  const returnRef = useRef<HTMLButtonElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLHeadingElement>(null);
  const [atBand, setAtBand] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const active = projects.find((p) => p.slug === activeSlug)!;
  const openCase = openSlug && cases[openSlug] ? openSlug : null;
  const caseProject = openCase ? projects.find((p) => p.slug === openCase)! : null;
  const pages = useMemo(
    () => (openCase && caseProject ? casePages(caseProject, cases[openCase], <TryItLaunchers items={cases[openCase].tryIt ?? []} />) : null),
    [openCase, caseProject, cases],
  );
  const nextCase = openCase ? caseStudies[(caseStudies.findIndex((p) => p.slug === openCase) + 1) % caseStudies.length] : null;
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
          setChosen((current) => activeAfterFilter(projects, target, current ?? projects[0].slug));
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

  const line = pages && caseProject ? chapterLine(caseProject, chapter, pages[Math.min(chapter, pages.length - 1)].face) : indexLine(active);
  usePublishIndex(line, openSlug !== null, atBand);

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

  const indexTop = () => rootRef.current!.getBoundingClientRect().top + window.scrollY;

  /** Opens a case study in place, from its first chapter, and shows its address. */
  const openCaseStudy = (slug: string, pushAddress = true) => {
    window.scrollTo({ top: indexTop(), behavior: 'instant' });
    activate(slug);
    setChapter(0);
    setOpenSlug(slug);
    if (pushAddress) {
      window.history.pushState(null, '', `/work/${slug}`);
      pushed.current = true;
    }
  };

  /**
   * Closes the open project; focus goes back to its name unless the reader has scrolled away from the
   * index. A case study gives up its address too (`syncAddress`), unless Back is what closed it.
   */
  const closeProject = async (restoreFocus = true, syncAddress = true) => {
    const state = opened.current;
    if (!state.slug || state.closing) return;
    state.closing = true;
    const slug = state.slug;
    const isCase = Boolean(cases[slug]);
    if (isCase && syncAddress) {
      if (restoreFocus && pushed.current) window.history.back();
      else window.history.replaceState(null, '', '/');
    }
    pushed.current = false;
    await closePanel(panelParts());
    if (isCase && restoreFocus) window.scrollTo({ top: indexTop(), behavior: 'instant' });
    // Scrolled on past the last chapter: the index gives back its extra height, and the section being
    // read stays where it is on screen.
    const anchor = !restoreFocus ? document.getElementById('services') : null;
    const before = anchor?.getBoundingClientRect().top ?? 0;
    flushSync(() => setOpenSlug(null));
    if (anchor) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' });
    state.closing = false;
    if (restoreFocus) listRef.current?.querySelector<HTMLElement>(`li[data-slug="${slug}"] a`)?.focus();
  };

  const nextCaseStudy = () => {
    if (!nextCase) return;
    window.scrollTo({ top: indexTop(), behavior: 'instant' });
    activate(nextCase.slug);
    setChapter(0);
    setOpenSlug(nextCase.slug);
    window.history.replaceState(null, '', `/work/${nextCase.slug}`);
  };

  // The address decides which case study is open: Back and Forward open and close them.
  useEffect(() => {
    const slug = caseInPath(pathname);
    const open = opened.current.slug;
    if (slug && cases[slug]) {
      if (open !== slug) openCaseStudy(slug, false);
    } else if (open && cases[open]) {
      void closeProject(true, false);
    }
    // Follows the address only; the handlers read their state from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Scrolling the index away closes an open project, so the slab never shows another line beside its details.
  useEffect(() => {
    if (!atBand) void closeProject(false);
    // closeProject reads its state from refs, so a stale copy behaves the same.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atBand]);

  // A link to one project (/#work-kinetix-athletics, or an old /work#… link sent here) opens it in place.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const slug = /^#work-(.+)$/.exec(window.location.hash)?.[1];
      const project = projects.find((p) => p.slug === slug);
      if (!project) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        rootRef.current?.scrollIntoView({ block: 'start' });
        if (project.caseStudy) activate(project.slug);
        else openProject(project.slug);
      });
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', follow);
    };
    // Runs once; activate and openProject only set state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextProject = () => {
    const candidates = visibleProjects(projects, filter).filter((p) => !p.caseStudy);
    const at = candidates.findIndex((p) => p.slug === openSlug);
    openProject(candidates[(at + 1) % candidates.length].slug);
  };

  // Opening runs before the panel is first painted, so its parts never flash in and then hide.
  useLayoutEffect(() => {
    const previous = opened.current.slug;
    opened.current.slug = openSlug;
    if (!openSlug || previous === openSlug) return;
    const parts = panelParts();
    if (previous) return refreshPanel(parts.panel);
    // A case study whose address was loaded is open from the first paint, without the opening motion.
    if (openedFromAddress.current) {
      openedFromAddress.current = false;
      void openPanel(parts, true);
      // The names were hidden by the server's markup until now; the opening keeps them hidden.
      rootRef.current!.removeAttribute('data-case-initial');
      return;
    }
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
      data-case={openCase ?? undefined}
      data-case-initial={initialCase ? '' : undefined}
      style={pages ? ({ '--pages': pages.length } as CSSProperties) : undefined}
    >
      <div className={styles.frame}>
      <h1 ref={statementRef} id="index-title" className={styles.statement}>
        James Patrick De Mesa, full-stack software engineer. Systems your business runs on; websites it’s found by.
      </h1>

      <ul ref={listRef} aria-label="Projects" className={styles.list} onKeyDown={onListKey} inert={openSlug !== null}>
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
                <a
                  href={project.caseStudy}
                  data-opens-case
                  {...shared}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !cases[project.slug]) return;
                    event.preventDefault();
                    openCaseStudy(project.slug);
                  }}
                >
                  {project.title}
                </a>
              ) : (
                <a
                  href={`/#work-${project.slug}`}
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

      {pages && caseProject && nextCase && (
        <CaseTrack
          key={caseProject.slug}
          ref={returnRef}
          project={caseProject}
          pages={pages}
          next={nextCase}
          onReturn={() => void closeProject()}
          onNext={nextCaseStudy}
          onChapter={setChapter}
        />
      )}

      {openSlug && !openCase && (
        <ProjectPanel
          ref={returnRef}
          project={projects.find((p) => p.slug === openSlug)!}
          onReturn={() => void closeProject()}
          onNext={nextProject}
        />
      )}
      </div>
    </section>
  );
}
