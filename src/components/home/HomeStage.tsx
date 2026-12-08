'use client';

import { projects } from '@/data/projects';
import { services } from '@/data/services';
import { phases } from '@/data/terms';
import type { Line } from '@/lib/scroll-index/lines';
import { useIdleMount } from '../live/useIdleMount';
import { backFace, frontFace, metaOf, morphFor, warmFaces } from '../index/faces';
import { Slab, SlabWarmup, type SlabTarget } from '../index/Slab';
import { useActiveLine } from './ActiveLine';
import styles from './HomeStage.module.css';

const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug)!;

interface Shown {
  target: SlabTarget;
  /** The other side, when the line has one to turn over to. */
  turnLabel?: string;
  caption: string;
}

function shownFor(line: Line, turned: boolean, github: React.ReactNode): Shown {
  const side = turned ? 'back' : 'front';
  const face = line.face;
  switch (face.kind) {
    case 'project': {
      const lead = projectBySlug(face.slug);
      if (line.section === 'services') {
        const service = services.find((s) => `service:${s.id}` === line.key)!;
        const other = projectBySlug(service.examples[1]);
        const shown = turned ? other : lead;
        return {
          target: { key: `${line.key}:${side}`, slug: shown.slug, order: line.order, face: frontFace(shown) },
          turnLabel: `Turn over: ${other.title}, another example`,
          caption: '',
        };
      }
      return {
        target: { key: `${line.key}:${side}`, slug: lead.slug, order: line.order + (turned ? 0.5 : 0), face: turned ? backFace(lead) : frontFace(lead) },
        turnLabel: lead.slabBack ? `Turn over: another screen from ${lead.title}` : undefined,
        caption: metaOf(lead),
      };
    }
    case 'github':
      return { target: { key: line.key, slug: line.key, order: line.order, face: { node: github, label: 'GitHub contributions in the last year' } }, caption: '' };
    case 'step': {
      const phase = phases[face.index];
      const label = `Step ${face.index + 1} of ${phases.length}: ${phase.title}${phase.pay ? `, ${phase.pay}` : ''}`;
      return { target: { key: line.key, slug: line.key, order: line.order, face: { node: <StepFace index={face.index} />, label } }, caption: '' };
    }
    case 'contact':
      throw new Error(`The ${face.kind} face is drawn in a later task`);
  }
}

/** A process step has no screen to show, so its face is typographic: the number, the title and the payment. */
function StepFace({ index }: { index: number }) {
  const phase = phases[index];
  return (
    <div className={styles.step}>
      <span className={styles.stepNumber}>{String(index + 1).padStart(2, '0')}</span>
      <span className={styles.stepTitle}>{phase.title}</span>
      {phase.pay && <span className={styles.stepPay}>{phase.pay}</span>}
    </div>
  );
}

/** The one slab, in a layer that stays on screen for the whole page and shows the active line's face. */
export function HomeStage() {
  const { line, indexOpen, turned, setTurned, faces } = useActiveLine();
  const warm = useIdleMount();
  const shown = shownFor(line, turned, faces.github);

  return (
    <div className={styles.layer} data-stage-layer>
      <Slab
        className={styles.slab}
        target={shown.target}
        preload={line.key === `project:${projects[0].slug}`}
        morphFor={morphFor}
        quiet={indexOpen}
        turn={shown.turnLabel ? { label: shown.turnLabel, pressed: turned, onTurn: () => setTurned(!turned) } : undefined}
      >
        {/* Where the list has no room beside the names, the active project's label rides under the slab. */}
        <p className={styles.caption} aria-hidden>
          {shown.caption}
        </p>
      </Slab>
      {warm && <SlabWarmup faces={warmFaces} />}
    </div>
  );
}
