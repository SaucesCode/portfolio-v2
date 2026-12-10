'use client';

import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import panel from '../panel/Panel.module.css';
import styles from './FullNotes.module.css';

const phoneQuery = '(max-width: 819.98px)';

/**
 * A chapter's longer version. Where the chapters stack (phones, and pages without JavaScript) it
 * opens in place under the short version; beside the slab, where each chapter is one screen, it
 * opens in the site's side panel instead, and Close or Escape returns to the button.
 */
export function FullNotes({ title, children }: { title: string; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const summaryRef = useRef<HTMLElement>(null);
  const [inPanel, setInPanel] = useState(false);

  const open = (event: MouseEvent) => {
    if (window.matchMedia(phoneQuery).matches) return;
    event.preventDefault();
    setInPanel(true);
    dialogRef.current?.showModal();
  };

  // The panel sits beside the details, not in it: a closed details hides everything inside, even a modal dialog.
  return (
    <>
      <details className={styles.notes}>
        <summary ref={summaryRef} className={styles.toggle} onClick={open}>
          <span data-closed>Read the full notes</span>
          <span data-open>Hide the full notes</span>
        </summary>
        <div className={styles.inline}>{children}</div>
      </details>
      <dialog
        ref={dialogRef}
        className={`${panel.dialog} ${styles.dialog}`}
        aria-label={`${title}: the full notes`}
        onClose={() => {
          setInPanel(false);
          summaryRef.current?.focus();
        }}
        onClick={(event) => event.target === dialogRef.current && dialogRef.current?.close()}
      >
        <div className={panel.frame}>
          <header className={panel.head}>
            <h2 className={panel.title}>{title}</h2>
            <button type="button" className={panel.close} onClick={() => dialogRef.current?.close()}>
              Close
            </button>
          </header>
          <div className={`${panel.body} ${styles.body}`}>{inPanel && children}</div>
        </div>
      </dialog>
    </>
  );
}
