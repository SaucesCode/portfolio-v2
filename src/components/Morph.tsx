import { ViewTransition, type ReactNode } from 'react';

/** The shared name that links a project's sheet on the homepage to the hero of its case study. */
export const morphName = (slug: string) => `work-${slug}`;

/**
 * Marks a piece of work as the same object on two pages, so following a link between them
 * moves it into place instead of swapping one picture for another. Only that pairing animates;
 * every other transition leaves it alone (default="none").
 *
 * Without a name it still renders the same wrapper, so a piece that gains or loses its name (the
 * slab, as it turns between projects) is never remounted mid-animation.
 */
export function Morph({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <ViewTransition name={name} share={name ? 'morph' : 'none'} default="none">
      {children}
    </ViewTransition>
  );
}
