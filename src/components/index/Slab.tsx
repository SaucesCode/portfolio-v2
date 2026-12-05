import Image from 'next/image';
import type { ReactNode } from 'react';
import type { Shot } from '@/data/projects';
import { cn } from '@/lib/utils';
import styles from './Slab.module.css';

export interface SlabFace {
  shot: Shot;
  alt: string;
  /** Posters that are not 16:10 are matted instead of cropped. */
  fit?: 'cover' | 'contain';
}

const sizes = '(min-width: 820px) 34vw, 86vw';

function Face({ face, side, visible, preload }: { face: SlabFace; side: 'front' | 'back'; visible: boolean; preload?: boolean }) {
  return (
    <div className={cn(styles.face, styles[side], face.fit === 'contain' && styles.matted)} data-face={side} data-visible={visible || undefined}>
      <Image
        src={face.shot.src}
        width={face.shot.width}
        height={face.shot.height}
        alt={visible ? face.alt : ''}
        sizes={sizes}
        preload={preload}
        className={styles.image}
      />
    </div>
  );
}

/**
 * The active project's screens on a thin 3D slab. One face shows at a time; `data-shown` names
 * the project the visible face belongs to.
 */
interface Props {
  front: SlabFace;
  back: SlabFace;
  shownSlug: string;
  preload?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Slab({ front, back, shownSlug, preload, className, children }: Props) {
  return (
    <div className={cn(styles.slab, className)} data-slab data-shown={shownSlug}>
      <div className={styles.stage}>
        <div className={styles.tilt} data-tilt>
          <div className={styles.spin} data-spin>
            <Face face={front} side="front" visible preload={preload} />
            <Face face={back} side="back" visible={false} />
            <span className={cn(styles.edge, styles.top)} />
            <span className={cn(styles.edge, styles.bottom)} />
            <span className={cn(styles.edge, styles.left)} />
            <span className={cn(styles.edge, styles.right)} />
          </div>
        </div>
        <div className={styles.shadow} aria-hidden />
      </div>
      {children}
    </div>
  );
}

/** Loads every face the index can show once the page is idle, so hovering never waits on a download. */
export function SlabWarmup({ faces }: { faces: SlabFace[] }) {
  return (
    <div hidden>
      {faces.map((face) => (
        <Image key={face.shot.src} src={face.shot.src} width={face.shot.width} height={face.shot.height} alt="" sizes={sizes} loading="eager" />
      ))}
    </div>
  );
}
