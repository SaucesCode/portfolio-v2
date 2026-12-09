import Image from 'next/image';
import type { ReactNode } from 'react';
import type { Shot } from '@/data/projects';
import { LiveBoundary } from './LiveBoundary';
import styles from './LiveFrame.module.css';

/**
 * A project's screenshot with its live demo laid over it. The screenshot holds the space from the
 * first paint; the live layer mounts later and fades in only once it has rendered, so the frame
 * never shifts and never shows a half-drawn demo.
 */
export function LiveFrame({
  shot,
  id,
  ready,
  layer,
}: {
  shot: Shot;
  id: 'software' | 'web';
  ready: boolean;
  /** The live layer, or null until the browser is idle. */
  layer: ReactNode | null;
}) {
  return (
    <span className={styles.frame}>
      <Image
        src={shot.src}
        width={shot.width}
        height={shot.height}
        sizes="(min-width: 1024px) 46vw, 92vw"
        alt=""
        draggable={false}
      />
      {layer && (
        <span className={styles.live} data-live={ready ? 'ready' : 'loading'} data-live-id={id}>
          <LiveBoundary>{layer}</LiveBoundary>
        </span>
      )}
      {ready ? (
        <span className={styles.badge}>Live demo · sample data, running in your browser</span>
      ) : (
        id === 'software' && <span className={styles.badge}>Demonstration data</span>
      )}
    </span>
  );
}
