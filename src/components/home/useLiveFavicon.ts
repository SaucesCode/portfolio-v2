'use client';

import { useEffect } from 'react';
import { iconSvg } from '@/lib/icon';
import type { Palette } from '@/lib/scroll-index/lines';

/** How long the palette must hold before the tab icon is redrawn, so a fast scroll redraws it once. */
const SETTLE_MS = 150;

const iconLink = () => document.querySelector<HTMLLinkElement>('link[rel="icon"]');

/**
 * Redraws the tab icon, the J, in the active line's colours. Leaving the homepage puts the static
 * icon back. Browsers that do not update a tab icon live keep showing the static one.
 */
export function useLiveFavicon(palette: Palette): void {
  useEffect(() => {
    const link = iconLink();
    const original = link?.getAttribute('href');
    return () => {
      if (link && original) link.setAttribute('href', original);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      iconLink()?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(iconSvg(palette.bg, palette.ink))}`);
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [palette.bg, palette.ink]);
}
