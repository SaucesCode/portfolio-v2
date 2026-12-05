'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { projects, type Project } from '@/data/projects';
import { activeAfterFilter, dialCounts, sideOf, visibleProjects, type DialFilter } from '@/lib/project-index';
import { useIdleMount } from '../live/useIdleMount';
import { morphName } from '../Morph';
import { Dial } from './Dial';
import { closePanel, openPanel, prefersReducedMotion, refreshPanel, reorderRows, type PanelParts } from './motion';
import { ProjectPanel } from './ProjectPanel';
import { Slab, SlabWarmup, type SlabFace } from './Slab';
import styles from './ProjectIndex.module.css';

const counts = dialCounts(projects);
const phoneQuery = '(max-width: 819.98px)';

/** "Personal project, built for…" and "Concept build for a fictional…" shorten to their first words. */
const shortProvenance = (project: Project) => project.provenance.split(/,| for /)[0];

const metaOf = (project: Project, i = projects.indexOf(project)) =>
  `${String(i + 1).padStart(2, '0')} · ${project.medium} · ${shortProvenance(project)} · ${project.year}`;

const frontFace = (project: Project): SlabFace => ({ shot: project.poster, alt: `${project.title}, ${project.medium.toLowerCase()}`, fit: project.posterFit });
const backFace = (project: Project): SlabFace => (project.slabBack ? { shot: project.slabBack, alt: `${project.title}, another screen` } : frontFace(project));
const morphFor = (slug: string) => (projects.find((p) => p.slug === slug)?.caseStudy ? morphName(slug) : undefined);
const warmFaces = projects.flatMap((p) => (p.slabBack ? [frontFace(p), backFace(p)] : [frontFace(p)]));

/**
 * The homepage's first screen: every project's name, set very large. The active one is filled,
 * the page takes its colours, and the slab shows its screens. The dial narrows the list.
 */
export function ProjectIndex() {
  const [activeSlug, setActiveSlug] = useState(projects[0].slug);
  const [filter, setFilter] = useState<DialFilter>('all');
  // The dial answers at once; the list follows when its rows have moved out of the way.
  const [dialFilter, setDialFilter] = useState<DialFilter>('all');
  const [turned, setTurned] = useState(false);
  const reorder = useRef({ busy: false, latest: 'all' as DialFilter, listed: 'all' as DialFilter });
  // A project without a case study opens in place; this is its slug while it is open.
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const opened = useRef<{ slug: string | null; closing: boolean }>({ slug: null, closing: false });
  const returnRef = useRef<HTMLButtonElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLHeadingElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const warm = useIdleMount();

  const active = projects.find((p) => p.slug === activeSlug)!;
  const visible = new Set(visibleProjects(projects, filter).map((p) => p.slug));

  const activate = (slug: string) => {
    setActiveSlug(slug);
    setTurned(false);
  };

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
          setActiveSlug((current) => activeAfterFilter(projects, target, current));
          setTurned(false);
        }),
      );
      run.listed = target;
    }
    run.busy = false;
  };

  // The pills wear the index's colours while it sits under them.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: '0px 0px -90% 0px' });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const html = document.documentElement.style;
    if (onScreen) {
      html.setProperty('--pill-bg', active.index.bg);
      html.setProperty('--pill-ink', active.index.ink);
    } else {
      html.removeProperty('--pill-bg');
      html.removeProperty('--pill-ink');
    }
  }, [onScreen, active]);

  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('--pill-bg');
      document.documentElement.style.removeProperty('--pill-ink');
    },
    [],
  );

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
      stage: root.querySelector<HTMLElement>('[data-stage]')!,
      quiet: [dialRef.current!, statementRef.current!, root.querySelector<HTMLElement>('[data-slab-foot]')!],
      panel: root.querySelector<HTMLElement>('[data-panel]')!,
    };
  };

  const openProject = (slug: string) => {
    activate(slug);
    setOpenSlug(slug);
  };

  const closeProject = async () => {
    const state = opened.current;
    if (!state.slug || state.closing) return;
    state.closing = true;
    const slug = state.slug;
    await closePanel(panelParts());
    flushSync(() => setOpenSlug(null));
    state.closing = false;
    listRef.current?.querySelector<HTMLElement>(`li[data-slug="${slug}"] a`)?.focus();
  };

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
    void openPanel(parts);
    returnRef.current?.focus({ preventScroll: true });
    if (!window.matchMedia(phoneQuery).matches) return;
    // On phones the panel takes the list's place, just under the sticky slab.
    const band = rootRef.current!.querySelector('[data-slab]')!.getBoundingClientRect().height;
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

  const palette = { '--index-bg': active.index.bg, '--index-ink': active.index.ink } as CSSProperties;

  return (
    <section
      ref={rootRef}
      id="index"
      aria-labelledby="index-title"
      className={styles.index}
      style={palette}
      data-active={activeSlug}
      data-filter={filter}
      data-open={openSlug ?? undefined}
    >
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

      <Slab
        className={styles.slab}
        target={{
          key: `${active.slug}:${turned ? 'back' : 'front'}`,
          slug: active.slug,
          order: projects.indexOf(active) + (turned ? 0.5 : 0),
          face: turned ? backFace(active) : frontFace(active),
        }}
        preload={activeSlug === projects[0].slug}
        morphFor={morphFor}
        quiet={openSlug !== null}
        turn={
          active.slabBack
            ? { label: `Turn over: another screen from ${active.title}`, pressed: turned, onTurn: () => setTurned((value) => !value) }
            : undefined
        }
      >
        {/* Where the list has no room beside the names, the active project's label rides under the slab. */}
        <p className={styles.caption} aria-hidden>
          {metaOf(active)}
        </p>
      </Slab>

      {openSlug && (
        <ProjectPanel
          ref={returnRef}
          project={projects.find((p) => p.slug === openSlug)!}
          onReturn={() => void closeProject()}
          onNext={nextProject}
        />
      )}

      {warm && <SlabWarmup faces={warmFaces} />}
    </section>
  );
}
