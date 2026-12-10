'use client';

import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useEffect } from 'react';

/** Where a wheel should scroll something other than the page: an open dialog, or a chapter taller than its space. */
const ownScroll = (node: HTMLElement) =>
  node.nodeName === 'DIALOG' || (node.hasAttribute('data-chapter') && node.scrollHeight > node.clientHeight);

/**
 * A mouse wheel moves the page in steps; on a computer with a mouse this eases those steps into one
 * glide (Lenis). Touch and trackpads already scroll smoothly, and Lenis leaves touch alone; a visitor
 * who asks for reduced motion keeps the browser's own scrolling.
 *
 * The site also scrolls the page itself (opening a study, the chapter arrows, the compass, the
 * assistant's links), so any click or key first stops the glide where it is: otherwise it would
 * carry on toward where the wheel was heading and pull the page back.
 */
export function SmoothScroll() {
  useEffect(() => {
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    const stop = () => {
      if (lenis?.isScrolling === 'smooth') lenis.reset();
    };
    const sync = () => {
      const wanted = mouse.matches && !reduced.matches;
      if (wanted && !lenis) lenis = new Lenis({ autoRaf: true, lerp: 0.12, prevent: ownScroll });
      if (!wanted && lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    sync();
    mouse.addEventListener('change', sync);
    reduced.addEventListener('change', sync);
    window.addEventListener('pointerdown', stop, { capture: true });
    window.addEventListener('keydown', stop, { capture: true });
    return () => {
      mouse.removeEventListener('change', sync);
      reduced.removeEventListener('change', sync);
      window.removeEventListener('pointerdown', stop, { capture: true });
      window.removeEventListener('keydown', stop, { capture: true });
      lenis?.destroy();
    };
  }, []);

  return null;
}
