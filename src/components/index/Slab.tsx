'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Shot } from '@/data/projects';
import { cn } from '@/lib/utils';
import { Morph } from '../Morph';
import { flipSlab, prefersReducedMotion, startTilt } from './motion';
import styles from './Slab.module.css';

/**
 * A face shows a real screenshot, or, for lines with no screen to show, content drawn on the slab;
 * `label` names that content for anyone who can't see it.
 */
export type SlabFace =
  | {
      shot: Shot;
      alt: string;
      /** Posters that are not 16:10 are matted instead of cropped. */
      fit?: 'cover' | 'contain';
    }
  | DrawnFace;

export interface DrawnFace {
  node: ReactNode;
  label: string;
}

/** What the slab should show: `key` names the face, `order` decides which way it turns. */
export interface SlabTarget {
  key: string;
  slug: string;
  order: number;
  face: SlabFace;
}

type Side = 'front' | 'back';

const sizes = '(min-width: 820px) 34vw, 86vw';
// An opened project grows the slab to at most 46vw (openPose in motion.ts); the faces then ask for that size.
const openSizes = '(min-width: 820px) 46vw, 86vw';

function Face({ face, side, visible, preload, grown }: { face: SlabFace; side: Side; visible: boolean; preload?: boolean; grown?: boolean }) {
  if ('node' in face) {
    return (
      <div
        className={cn(styles.face, styles[side], styles.drawn)}
        data-face={side}
        data-visible={visible || undefined}
        role={visible ? 'img' : undefined}
        aria-label={visible ? face.label : undefined}
        aria-hidden={visible ? undefined : true}
      >
        {face.node}
      </div>
    );
  }
  return (
    <div className={cn(styles.face, styles[side], face.fit === 'contain' && styles.matted)} data-face={side} data-visible={visible || undefined}>
      <Image
        src={face.shot.src}
        width={face.shot.width}
        height={face.shot.height}
        alt={visible ? face.alt : ''}
        sizes={grown ? openSizes : sizes}
        preload={preload}
        className={styles.image}
      />
    </div>
  );
}

/** Waits for a face's image to be ready to paint, but never long enough to make the slab feel stuck. */
function imageReady(img: HTMLImageElement | null | undefined): Promise<void> {
  if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
  return Promise.race([img.decode().catch(() => undefined), new Promise<void>((resolve) => setTimeout(resolve, 300))]);
}

interface Props {
  target: SlabTarget;
  preload?: boolean;
  className?: string;
  /** Shown under the slab; the turn-over button sits beside it. */
  children?: ReactNode;
  turn?: { label: string; pressed: boolean; onTurn: () => void };
  /** The shared name linking the shown project to its case study hero, and that case study's path. */
  morphFor?: (slug: string) => { name: string; href: string } | undefined;
  /** While a project is open the slab is grown, and the caption and turn-over step back and cannot be reached. */
  quiet?: boolean;
  /** The slab stops floating and faces the screen squarely, for a face that is read and clicked. */
  still?: boolean;
}

/**
 * The active project's screens on a thin 3D slab. A new target loads onto the hidden face and the
 * slab turns half a revolution to it; targets that arrive mid-turn wait, and only the latest is
 * shown when the turn lands. With reduced motion the faces cross-fade instead.
 */
export function Slab({ target, preload, className, children, turn, morphFor, quiet, still }: Props) {
  const [sides, setSides] = useState<Record<Side, SlabTarget>>({ front: target, back: target });
  const [visible, setVisible] = useState<Side>('front');
  const spinRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const run = useRef({ sides, visible: 'front' as Side, angle: 0, busy: false, latest: target });

  useEffect(() => (still ? undefined : startTilt(tiltRef.current!)), [still]);

  // The slab takes the shared name only on the way to the shown project's case study. React's development
  // build keeps a name registered after the slab drops it, so carrying names while turning would leave a
  // stale one to clash with the case study's when that page opens.
  const [leaving, setLeaving] = useState<string | null>(null);
  useEffect(() => {
    if (!morphFor) return;
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      if (!link || link.origin !== location.origin) return;
      const state = run.current;
      const slug = state.sides[state.visible].slug;
      if (morphFor(slug)?.href === link.pathname) setLeaving(slug);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [morphFor]);

  const advance = useCallback(async () => {
    const state = run.current;
    if (state.busy) return;
    state.busy = true;
    while (state.sides[state.visible].key !== state.latest.key) {
      const next = state.latest;
      const showing = state.sides[state.visible];
      const hidden: Side = state.visible === 'front' ? 'back' : 'front';
      state.sides = { ...state.sides, [hidden]: next };
      flushSync(() => setSides(state.sides));
      if (!prefersReducedMotion()) {
        await imageReady(spinRef.current?.querySelector<HTMLImageElement>(`[data-face="${hidden}"] img`));
        state.angle += next.order >= showing.order ? 180 : -180;
        await flipSlab(spinRef.current!, state.angle);
      }
      state.visible = hidden;
      setVisible(hidden);
    }
    state.busy = false;
  }, []);

  useEffect(() => {
    run.current.latest = target;
    // Out of the effect first: the turn renders the hidden face synchronously before it starts.
    void Promise.resolve().then(advance);
    // The key is the target's identity; the object itself is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.key, advance]);

  const morph = leaving && leaving === sides[visible].slug ? morphFor?.(leaving)?.name : undefined;

  return (
    <div className={cn(styles.slab, still && styles.still, className)} data-slab data-shown={sides[visible].slug} data-morph={morph}>
      <Morph name={morph}>
        <div className={styles.stage} data-stage>
          <div ref={tiltRef} className={styles.tilt} data-tilt>
            <div ref={spinRef} className={styles.spin} data-spin>
              <Face face={sides.front.face} side="front" visible={visible === 'front'} preload={preload} grown={quiet} />
              <Face face={sides.back.face} side="back" visible={visible === 'back'} grown={quiet} />
              <span className={cn(styles.edge, styles.top)} />
              <span className={cn(styles.edge, styles.bottom)} />
              <span className={cn(styles.edge, styles.left)} />
              <span className={cn(styles.edge, styles.right)} />
            </div>
          </div>
          <div className={styles.shadow} aria-hidden />
        </div>
      </Morph>
      <div className={styles.foot} data-slab-foot inert={quiet}>
        {children}
        {turn && (
          <button type="button" className={styles.turn} aria-label={turn.label} aria-pressed={turn.pressed} onClick={turn.onTurn}>
            Turn over
          </button>
        )}
      </div>
    </div>
  );
}

/** Loads every face the index can show once the page is idle, so hovering never waits on a download. */
export function SlabWarmup({ faces }: { faces: SlabFace[] }) {
  return (
    <div hidden>
      {faces.flatMap((face) => ('shot' in face ? [face] : [])).map((face) => (
        <Image key={face.shot.src} src={face.shot.src} width={face.shot.width} height={face.shot.height} alt="" sizes={sizes} loading="eager" />
      ))}
    </div>
  );
}
