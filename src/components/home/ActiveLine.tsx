'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { projects } from '@/data/projects';
import type { Need } from '@/lib/inquiry/rules';
import { indexLine, lineByKey, type Line, type Palette } from '@/lib/scroll-index/lines';
import type { DrawnFace } from '../index/Slab';
import { HomeStage } from './HomeStage';
import styles from './ActiveLine.module.css';

/** Faces drawn on the server and handed to the slab: About's GitHub year. */
export interface PageFaces {
  github: DrawnFace;
}

const phoneQuery = '(max-width: 819.98px)';

/** Where a line becomes active: the middle of the screen, or just under the slab's card on phones. */
export const bandMargin = (phone: boolean) => (phone ? '-62% 0px -38% 0px' : '-50% 0px -50% 0px');
export const isPhone = () => window.matchMedia(phoneQuery).matches;

interface IndexState {
  line: Line;
  /** A project is open in place. */
  open: boolean;
  /** The index crosses the band, so its own active project is the page's line. */
  atBand: boolean;
}

interface Value {
  line: Line;
  /** The index's own active project, which the menu's Work line wears. */
  indexPalette: Palette;
  indexOpen: boolean;
  turned: boolean;
  setTurned: (turned: boolean) => void;
  contactFocus: Need | null;
  setContactFocus: (id: Need | null) => void;
  faces: PageFaces;
  publishIndex: (state: IndexState) => void;
}

const ActiveLineContext = createContext<Value | null>(null);

export function useActiveLine(): Value {
  const value = useContext(ActiveLineContext);
  if (!value) throw new Error('useActiveLine needs an ActiveLineProvider');
  return value;
}

/** The active line where there is one (the homepage), or null on every other page. */
export function useOptionalActiveLine(): Value | null {
  return useContext(ActiveLineContext);
}

/** The index reports its active project, whether one is open, and whether it is the line at the band. */
export function usePublishIndex(line: Line, open: boolean, atBand: boolean): void {
  const { publishIndex } = useActiveLine();
  // The line object is rebuilt on every render; its key is its identity.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => publishIndex({ line, open, atBand }), [publishIndex, line.key, open, atBand]);
}

/** Scrolls so the element's line name sits on the band again, after a layout change moved it. */
function recentre(el: Element) {
  const name = (el.querySelector('[data-line-name]') ?? el).getBoundingClientRect();
  const band = window.innerHeight * (isPhone() ? 0.62 : 0.5);
  window.scrollBy({ top: name.top + name.height / 2 - band, behavior: 'instant' });
}

/** How long the page must be still before a jump that left the band empty is settled. */
const SETTLE_MS = 120;

/**
 * The line nearest the band, for when scrolling has stopped with no line on it and the line that was
 * active is nowhere on screen: a jump from the menu or the compass, not a pause between two lines.
 */
function nearestLine(main: HTMLElement, current: string | null): string | null {
  const band = window.innerHeight * (isPhone() ? 0.62 : 0.5);
  // Over the index, the index decides.
  const index = main.querySelector('#index')?.getBoundingClientRect();
  if (index && index.top <= band && index.bottom >= band) return null;
  const candidates = [...main.querySelectorAll<HTMLElement>('[data-line], [data-line-lead]')].filter((el) => !el.closest('#index'));
  const keyOf = (el: HTMLElement) => (el.dataset.line ?? el.dataset.lineLead)!;
  const rects = candidates.map((el) => ({ key: keyOf(el), rect: el.getBoundingClientRect() }));
  if (rects.some(({ rect }) => rect.top <= band && rect.bottom >= band)) return null;
  const onScreen = (key: string) => rects.some((r) => r.key === key && r.rect.bottom > 0 && r.rect.top < window.innerHeight);
  if (current && onScreen(current)) return null;
  const distance = ({ rect }: { rect: DOMRect }) => (rect.top > band ? rect.top - band : band - rect.bottom);
  const nearest = rects.reduce<(typeof rects)[number] | null>((best, r) => (!best || distance(r) < distance(best) ? r : best), null);
  return nearest && onScreen(nearest.key) ? nearest.key : null;
}

/**
 * The homepage's main element and the one thing it follows: the active line. Above the band the
 * index decides it; below, the line crossing the band does. The line sets the page's colours, and
 * the slab, in its own layer over the page, shows the line's face. The site navigation (`nav`) sits
 * before the main element but inside the provider, so it can wear the line's ink.
 */
/**
 * `initialLine`: a case study's own address opens with its first chapter, so the page as sent
 * already carries the study's colours and picture instead of the first project's.
 */
export function ActiveLineProvider({ children, faces, nav, initialLine }: { children: ReactNode; faces: PageFaces; nav: ReactNode; initialLine?: Line }) {
  const [index, setIndex] = useState<IndexState>({ line: initialLine ?? indexLine(projects[0]), open: Boolean(initialLine), atBand: true });
  const [bandKey, setBandKey] = useState<string | null>(null);
  const [turnedFor, setTurnedFor] = useState<string | null>(null);
  const [contactFocus, setContactFocus] = useState<Need | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const publishIndex = useCallback((next: IndexState) => {
    setIndex((current) =>
      current.line.key === next.line.key && current.open === next.open && current.atBand === next.atBand ? current : next,
    );
    // Back at the index, a line read earlier further down must not come back when the index leaves.
    if (next.atBand) setBandKey(null);
  }, []);

  const line = (!index.atBand && bandKey && lineByKey(bandKey)) || index.line;
  const turned = turnedFor === line.key;
  const setTurned = useCallback((value: boolean) => setTurnedFor(value ? line.key : null), [line.key]);

  useEffect(() => {
    const main = mainRef.current!;
    const media = window.matchMedia(phoneQuery);
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const { line, lineLead } = (entry.target as HTMLElement).dataset;
            if (entry.isIntersecting) setBandKey((line ?? lineLead)!);
          }
        },
        { rootMargin: bandMargin(media.matches) },
      );
      main.querySelectorAll('[data-line], [data-line-lead]').forEach((el) => observer!.observe(el));
    };
    // Crossing the breakpoint reflows the page; the line being read is put back on the band.
    const onBreakpoint = () => {
      const active = main.querySelector('[data-line][data-active]');
      if (active) requestAnimationFrame(() => recentre(active));
      watch();
    };
    // The band is one pixel tall, so a fast or smooth jump can carry every line past it between frames,
    // or stop with the band in a gap. Once the page is still, such a jump settles on the nearest line.
    let settle = 0;
    const onScroll = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        setBandKey((current) => nearestLine(main, current) ?? current);
      }, SETTLE_MS);
    };
    watch();
    media.addEventListener('change', onBreakpoint);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      media.removeEventListener('change', onBreakpoint);
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(settle);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const main = mainRef.current!;
    main.querySelectorAll('[data-line][data-active]').forEach((el) => el.removeAttribute('data-active'));
    main.querySelector(`[data-line="${line.key}"]`)?.setAttribute('data-active', '');
  }, [line.key]);

  // The site's dialogs open in the top layer, away from the main element, so the line's colours are
  // also set on the root for them to wear; leaving the homepage takes them away again.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--line-bg', line.palette.bg);
    root.setProperty('--line-ink', line.palette.ink);
  }, [line.palette]);

  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('--line-bg');
      document.documentElement.style.removeProperty('--line-ink');
    },
    [],
  );

  const value = useMemo<Value>(
    () => ({ line, indexPalette: index.line.palette, indexOpen: index.open, turned, setTurned, contactFocus, setContactFocus, faces, publishIndex }),
    [line, index.line.palette, index.open, turned, setTurned, contactFocus, faces, publishIndex],
  );

  const palette = { '--page-bg': line.palette.bg, '--page-ink': line.palette.ink } as CSSProperties;

  return (
    <ActiveLineContext.Provider value={value}>
      {nav}
      <main ref={mainRef} id="main-content" className={styles.main} style={palette} data-active-section={line.section}>
        <div className={styles.flow}>{children}</div>
        <HomeStage />
      </main>
    </ActiveLineContext.Provider>
  );
}
