'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { inquiryHref, site } from '@/data/site';
import { AskPanel } from '../ask/AskPanel';
import { cn } from '@/lib/utils';
import styles from './SitePills.module.css';

const sections = [
  { id: 'work', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'process', label: 'Process' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

/**
 * The site's navigation as three pills in the top corners. On the homepage they float over the
 * project index and take its colours; elsewhere they stick to the top in the site's own ink.
 * Away from home, Work leads to the work page, Contact stays on the page (every page ends with it),
 * and the rest lead back to the homepage's sections.
 */
export function SitePills({ onHome }: { onHome: boolean }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const href = (id: string) => {
    if (onHome) return id === 'work' ? '/work' : `#${id}`;
    if (id === 'contact') return '#contact';
    return id === 'work' ? '/work' : `/#${id}`;
  };

  const items = onHome ? sections : [{ id: 'home', label: 'Home' }, ...sections];

  return (
    <nav ref={navRef} aria-label="Site" className={cn(styles.pills, onHome && styles.floating)}>
      <div className={styles.side}>
        <button
          ref={buttonRef}
          type="button"
          className={cn(styles.pill, styles.ghost)}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
        >
          {site.name}
        </button>
        <ul id={menuId} aria-label="Sections" className={styles.menu} hidden={!open}>
          {items.map((item) => {
            const target = item.id === 'home' ? '/' : href(item.id);
            const close = () => setOpen(false);
            return (
              <li key={item.id}>
                {target.startsWith('#') ? (
                  <a href={target} className={styles.item} onClick={close}>
                    {item.label}
                  </a>
                ) : (
                  <Link href={target} className={styles.item} onClick={close}>
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className={styles.side}>
        <AskPanel triggerClassName={cn(styles.pill, styles.ghost, styles.ask)} />
        <a href={inquiryHref} data-inquiry="" aria-label="Start a project" className={cn(styles.pill, styles.solid)}>
          <span className={styles.short}>Start</span>
          <span className={styles.long}>Start a project</span>
        </a>
      </div>
    </nav>
  );
}
