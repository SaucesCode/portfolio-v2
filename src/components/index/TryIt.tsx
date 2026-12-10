'use client';

import { useEffect, useRef, useState } from 'react';
import type { TryIt } from '@/cases/types';
import panel from '../panel/Panel.module.css';
import styles from './TryIt.module.css';

/**
 * A case study's interactive pieces, each opened full-screen over the page in the site's panel.
 * A piece is only mounted while it is open; Close (or Escape) returns focus to its button. A link to
 * the study ending in a piece's id (or #try, for the first) opens that piece.
 */
export function TryItLaunchers({ items }: { items: TryIt[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openers = useRef(new Map<string, HTMLButtonElement>());
  const open = items.find((item) => item.id === openId);

  const show = (id: string) => {
    setOpenId(id);
    dialogRef.current?.showModal();
  };

  useEffect(() => {
    let frame = 0;
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      const item = id === 'try' ? items[0] : items.find((candidate) => candidate.id === id);
      // The dialog opens after the study has laid itself out, never while another one is open.
      if (item && !document.querySelector('dialog[open]')) frame = requestAnimationFrame(() => show(item.id));
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', fromHash);
    };
  }, [items]);

  return (
    <>
      <p>Pieces of the work you can use here, each opened full-screen.</p>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.id}>
            <button
              ref={(el) => {
                if (el) openers.current.set(item.id, el);
              }}
              type="button"
              className={styles.open}
              onClick={() => show(item.id)}
            >
              {item.label}
              <span aria-hidden>→</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialogRef}
        className={`${panel.dialog} ${styles.dialog}`}
        aria-labelledby="try-it-title"
        onClose={(event) => {
          // A dialog inside a piece (the demo's own full-screen view) closing is not this panel closing.
          if (event.target !== event.currentTarget) return;
          if (openId) openers.current.get(openId)?.focus();
          setOpenId(null);
          // Closed, the piece's address goes too, so reloading the study does not open it again.
          if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
        }}
      >
        <div className={panel.frame}>
          <header className={panel.head}>
            <h2 id="try-it-title" className={`${panel.title} ${styles.title}`}>
              {open?.title}
            </h2>
            <button type="button" className={panel.close} onClick={() => dialogRef.current?.close()}>
              Close
            </button>
          </header>
          <div className={`${panel.body} ${styles.body}`}>{open?.node}</div>
        </div>
      </dialog>
    </>
  );
}
