import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './Sheet.module.css';

interface Row {
  label: string;
  value: ReactNode;
  href?: string;
}

/** Mono labels beside plain values; a row with an href links its value. */
export function SpecTable({ rows }: { rows: Row[] }) {
  return (
    <dl className={styles.spec}>
      {rows.map((row) => (
        <div key={row.label} className={styles.specRow}>
          <dt className={styles.specLabel}>{row.label}</dt>
          <dd>
            {row.href ? (
              <Link href={row.href} className={styles.specLink}>
                {row.value}
                <ArrowRight aria-hidden size={16} strokeWidth={2.25} />
              </Link>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
