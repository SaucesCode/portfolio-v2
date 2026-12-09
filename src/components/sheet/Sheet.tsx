import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import styles from './Sheet.module.css';

interface StripProps {
  number: number;
  title: string;
  meta?: string;
}

const sheetNumber = (number: number) => `Sheet ${String(number).padStart(2, '0')}`;

function StripText({ number, title, meta, titleId }: StripProps & { titleId?: string }) {
  return (
    <>
      <span className={styles.number}>{sheetNumber(number)}</span>
      <span className={styles.dot} aria-hidden>
        ·
      </span>
      <span id={titleId}>{title}</span>
      {meta && <span className={styles.meta}>{meta}</span>}
    </>
  );
}

/** A sheet's title strip on its own: a link back to the sheet when given an href. */
export function SheetStrip({ number, title, meta, href }: StripProps & { href?: string }) {
  if (href) {
    return (
      <a href={href} className={styles.strip}>
        <StripText number={number} title={title} meta={meta} />
      </a>
    );
  }
  return (
    <div className={styles.strip}>
      <StripText number={number} title={title} meta={meta} />
    </div>
  );
}

/**
 * A static drawing sheet: a titled section with the strip, the grid and the registration marks.
 * The compact density trims the margins for content that brings its own, such as the hero.
 */
export function Sheet({
  id,
  number,
  title,
  meta,
  tone = 'default',
  density = 'regular',
  children,
}: StripProps & { id: string; tone?: 'default' | 'inverse'; density?: 'regular' | 'compact'; children: ReactNode }) {
  const titleId = `${id}-sheet-title`;
  return (
    <section id={id} aria-labelledby={titleId} data-sheet-tone={tone} className={cn(styles.sheet, styles.sheetSurface)}>
      <header className={styles.strip}>
        <StripText number={number} title={title} meta={meta} titleId={titleId} />
      </header>
      <div className={styles.body} data-density={density}>
        {children}
      </div>
    </section>
  );
}
