import type { Project } from '@/data/projects';

export type DialSide = 'software' | 'web';
export type DialFilter = DialSide | 'all';

/** Experiments are built things, so the dial counts them as systems. */
export function sideOf(project: Project): DialSide {
  return project.category === 'web' ? 'web' : 'software';
}

export function visibleProjects(list: Project[], filter: DialFilter): Project[] {
  return filter === 'all' ? list : list.filter((p) => sideOf(p) === filter);
}

export function dialCounts(list: Project[]): Record<DialFilter, number> {
  return {
    all: list.length,
    software: visibleProjects(list, 'software').length,
    web: visibleProjects(list, 'web').length,
  };
}

/** The active project stays active if the filter keeps it; otherwise the first visible one takes over. */
export function activeAfterFilter(list: Project[], filter: DialFilter, activeSlug: string): string {
  const visible = visibleProjects(list, filter);
  return visible.some((p) => p.slug === activeSlug) ? activeSlug : (visible[0]?.slug ?? activeSlug);
}
