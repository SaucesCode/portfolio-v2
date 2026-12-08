/** Relative luminance of a #rrggbb colour, as WCAG 2.2 defines it. */
export function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two #rrggbb colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The colour `fg` shows as when drawn at `alpha` opacity over `bg`, as #rrggbb. */
export function blend(fg: string, bg: string, alpha: number): string {
  return `#${[1, 3, 5]
    .map((i) => {
      const mixed = Math.round(parseInt(fg.slice(i, i + 2), 16) * alpha + parseInt(bg.slice(i, i + 2), 16) * (1 - alpha));
      return mixed.toString(16).padStart(2, '0');
    })
    .join('')}`;
}
