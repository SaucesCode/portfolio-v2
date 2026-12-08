/**
 * The site's mark: a heavy, wide J cropped by its square, the way the index's names are cropped by the
 * screen. Edges sit on even units so they land on whole pixels at 16 px; the hook's end is cut on a
 * rising slope, like the slab's top edge at rest.
 */
export const J_PATH =
  'M20 0H30V20C30 26 25.2 30 17 30H15C6.8 30 2 26 2 20V18L12 16V20C12 21.4 13.4 22 16 22C18.6 22 20 21.4 20 20V0Z';

/** The mark as a complete SVG: a square in `bg` with the J in `ink`. */
export function iconSvg(bg: string, ink: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="2" fill="${bg}"/><path d="${J_PATH}" fill="${ink}"/></svg>`;
}
