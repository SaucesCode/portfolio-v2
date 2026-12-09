'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from 'react';
import { projects } from '@/data/projects';
import { menuPalette } from '@/lib/scroll-index/lines';
import { useOptionalActiveLine } from '../home/ActiveLine';
import styles from './SiteMenu.module.css';

type Dest = Parameters<typeof menuPalette>[0];

const sections: { dest: Dest; label: string }[] = [
  { dest: 'work', label: 'Work' },
  { dest: 'services', label: 'Services' },
  { dest: 'process', label: 'Process' },
  { dest: 'about', label: 'About' },
  { dest: 'contact', label: 'Contact' },
];

/**
 * On the homepage every line is an anchor on the page. Elsewhere Work leads to the work page, Contact
 * stays on the page (every page ends with it), and the rest lead back to the homepage's sections.
 */
function hrefFor(dest: Dest, onHome: boolean): string {
  if (dest === 'home') return '/';
  if (onHome) return dest === 'work' ? '#index' : `#${dest}`;
  if (dest === 'work') return '/work';
  return dest === 'contact' ? '#contact' : `/#${dest}`;
}

interface Props {
  id: string;
  open: boolean;
  onHome: boolean;
  onClose: () => void;
  /** The wordmark that opened the menu, which takes focus back when it closes. */
  returnFocus: RefObject<HTMLElement | null>;
}

/**
 * The menu is itself an index: the destinations as giant outlined lines. The one under the pointer
 * or keyboard focus fills, and the whole menu takes the colours that destination wears on the page.
 */
export function SiteMenu({ id, open, onHome, onClose, returnFocus }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const active = useOptionalActiveLine();
  const [pointed, setPointed] = useState<Dest | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const items = onHome ? sections : [{ dest: 'home' as const, label: 'Home' }, ...sections];
  const palette = pointed ? menuPalette(pointed, active?.indexPalette ?? projects[0].index) : active?.line.palette;
  const colours = palette ? ({ '--menu-bg': palette.bg, '--menu-ink': palette.ink } as CSSProperties) : undefined;
  const close = () => dialogRef.current?.close();

  // A modal dialog keeps the page inert, but Tab can still leave for the browser's own controls;
  // here it wraps from the last control to the first and back.
  const trapTab = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button')];
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id={id}
      aria-label="Menu"
      className={styles.menu}
      style={colours}
      onKeyDown={trapTab}
      onClose={() => {
        setPointed(null);
        onClose();
        returnFocus.current?.focus();
      }}
    >
      <div className={styles.top}>
        <p className={styles.label}>Menu</p>
        <button type="button" className={styles.close} onClick={close}>
          Close
        </button>
      </div>
      <ul aria-label="Sections" className={styles.lines}>
        {items.map(({ dest, label }) => {
          const href = hrefFor(dest, onHome);
          const props = {
            className: styles.line,
            'data-pointed': pointed === dest ? '' : undefined,
            onPointerEnter: () => setPointed(dest),
            onFocus: () => setPointed(dest),
            onClick: close,
          };
          return (
            <li key={dest}>
              {href.startsWith('#') ? (
                <a href={href} {...props}>
                  {label}
                </a>
              ) : (
                <Link href={href} {...props}>
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </dialog>
  );
}
