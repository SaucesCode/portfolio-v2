// With the extension, so the icon script can run this file in plain Node.
import { contrastRatio } from './contrast.ts';

/*
 * The site's mark: a heavy, wide J whose top is sliced off on the slab's rising slope and lifted
 * clear, like the slab resting on the letter. The hook's end is cut on the same slope. Edges sit on
 * even units of the 32-unit box, so they land on whole pixels at 16 px. There is no ground: the J
 * stands on whatever the browser's tab is, in the site's ink for a light or a dark tab.
 */
export const J_CAP = 'M18 2H28V6L18 8Z';
export const J_BODY = 'M18 10L28 8V19C28 26.5 23.2 30 16 30C8.8 30 4 26.5 4 20.5V18L14 16V19C14 20.8 15 21.6 16 21.6C17 21.6 18 20.8 18 19Z';

interface Colours {
  ink: string;
  cap: string;
  /** Drawn inside the cap's edge when the cap alone would fade into the tab. */
  outline?: string;
}

/** The site's ink and signal blue for each tab theme, and a typical tab of that theme to stand out from. */
const site = {
  light: { ink: '#141619', cap: '#2633e8', tab: '#f1f3f4' },
  dark: { ink: '#e3e4df', cap: '#8e97ff', tab: '#35363a' },
};

/** Below this the cap would not read as a shape against the tab (WCAG's 3:1 for graphics). */
const SHAPE_CONTRAST = 3;

const rules = ({ ink, cap, outline }: Colours) => `.j{fill:${ink}}.c{fill:${cap}${outline ? `;stroke:${outline};stroke-width:2px` : ''}}`;

// The outline is twice as wide as it shows and clipped to the cap, so it stays inside the slice.
const mark = `<clipPath id="k"><path d="${J_CAP}"/></clipPath><path class="c" d="${J_CAP}" clip-path="url(#k)"/><path class="j" d="${J_BODY}"/>`;

const svg = (style: string, body = mark) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><style>${style}</style>${body}</svg>`;

/** The mark in fixed colours, for previews. */
export function markSvg(colours: Colours): string {
  return svg(rules(colours));
}

/**
 * The tab icon: the J in the site's ink for the browser's light or dark theme, its cap in the site's
 * signal blue, or, live on the homepage, in the active line's colour, outlined in the ink only on a
 * tab it would fade into.
 */
export function iconSvg(lineColour?: string): string {
  const scheme = ({ ink, cap, tab }: (typeof site)['light']): Colours =>
    !lineColour ? { ink, cap } : { ink, cap: lineColour, outline: contrastRatio(lineColour, tab) < SHAPE_CONTRAST ? ink : undefined };
  return svg(`${rules(scheme(site.light))}@media (prefers-color-scheme:dark){${rules(scheme(site.dark))}}`);
}

/** The Apple touch icon: phones mask the corners and show no transparency, so the J sits on the site's dark. */
export function appleIconSvg(): string {
  return svg(rules(site.dark), `<rect width="32" height="32" fill="#141619"/><g transform="translate(5.6 5.6) scale(0.65)">${mark}</g>`);
}
