'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { inquiryHref } from '@/data/site';
import { cn } from '@/lib/utils';
import { AskPanel } from '../ask/AskPanel';
import { useOptionalActiveLine } from '../home/ActiveLine';
import { SiteMenu } from './SiteMenu';
import styles from './SiteNav.module.css';

/** The short rule beside each control, which draws out on hover and focus. */
const Rule = () => <span aria-hidden className={styles.rule} />;

/**
 * The site's bar, set in the index's language: the wordmark in the wide capitals, which opens the
 * menu (and links home without JavaScript), and two mono controls. On the homepage it floats over
 * the page in the active line's colours; elsewhere it sticks to the top in the site's. Either way it
 * takes a background only once the page scrolls under it.
 */
export function SiteNav({ onHome }: { onHome: boolean }) {
  const active = useOptionalActiveLine();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const wordmarkRef = useRef<HTMLAnchorElement>(null);
  const menuId = useId();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openMenu = (event: MouseEvent<HTMLAnchorElement>) => {
    // A modified click keeps the link's own meaning: home, in a new tab or window.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(true);
  };

  const colours = active ? ({ '--nav-ink': active.line.palette.ink, '--nav-bg': active.line.palette.bg } as CSSProperties) : undefined;

  return (
    <nav aria-label="Site" className={cn(styles.bar, onHome ? styles.floating : styles.sticky, scrolled && styles.grounded)} style={colours}>
      <Link
        ref={wordmarkRef}
        href="/"
        className={styles.wordmark}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={openMenu}
      >
        <span>
          <span className={styles.part}>James Patrick</span> <span className={styles.part}>De Mesa</span>
        </span>
      </Link>
      <div className={styles.actions}>
        <AskPanel
          triggerClassName={styles.link}
          triggerContent={
            <>
              <span>Ask</span>
              <Rule />
            </>
          }
        />
        <a href={inquiryHref} data-inquiry="" aria-label="Start a project" className={styles.link}>
          <span className={styles.short}>Start</span>
          <span className={styles.long}>Start a project</span>
          <Rule />
        </a>
      </div>
      <SiteMenu id={menuId} open={open} onHome={onHome} onClose={() => setOpen(false)} returnFocus={wordmarkRef} />
    </nav>
  );
}
