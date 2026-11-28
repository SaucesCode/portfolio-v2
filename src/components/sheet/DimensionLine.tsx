import styles from './Sheet.module.css';

/** A labelled line between two end ticks, for counts, spans and sequences. */
export function DimensionLine({ label }: { label: string }) {
  return <p className={styles.dimension}>{label}</p>;
}
