import type { ReactNode } from 'react';
import type { Side } from '@/lib/scroll-index/lines';
import styles from './Section.module.css';

/** A section's own heading, in the index's wide capitals, one size for every section after it. */
export const sectionHeading =
  'font-wide text-[clamp(2rem,1.25rem+3vw,4rem)] leading-[0.95] font-black tracking-[-0.025em] text-balance uppercase';

interface SectionProps {
  id: string;
  /** The mono label over the section: its name on the left, a count or note on the right. */
  label: string;
  meta?: string;
  /** Rendered as the section's h2; leave it out when the children bring their own headings. */
  title?: string;
  /** The id of the heading that names the section. Defaults to `<id>-title`. */
  titleId?: string;
  /** `closing`: About and Contact, dark in both colour schemes. */
  tone?: 'default' | 'closing';
  /**
   * The line that is active while the band crosses this section's label and heading: its first.
   * Arriving at the section by a link lands the heading there, before any of its lines.
   */
  lead?: string;
  /** The side the slab stands on beside this section (see slabSide); the content takes the other. */
  slab: Side;
  children: ReactNode;
}

/** A homepage section after the index: a ruled mono label, then the content on the site's own ground. */
export function Section({ id, label, meta, title, titleId = `${id}-title`, tone = 'default', lead, slab, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={titleId} data-sheet-tone={tone} data-slab-side={slab} className={styles.section}>
      <div className={styles.inner}>
        <div data-line-lead={lead}>
          <p data-section-label className={styles.label}>
            <span>{label}</span>
            {meta && <span className={styles.meta}>{meta}</span>}
          </p>
          {title && (
            <h2 id={titleId} className={`${sectionHeading} ${styles.title}`}>
              {title}
            </h2>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
