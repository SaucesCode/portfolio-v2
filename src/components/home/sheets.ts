import { caseStudies } from '@/data/projects';
import { services } from '@/data/services';
import { phases } from '@/data/terms';

export interface HomeSheet {
  id: string;
  number: number;
  title: string;
  meta: string;
}

/** The homepage's drawing set, in order. Each sheet's strip is lettered from this list. */
export const homeSheets: HomeSheet[] = [
  { id: 'top', number: 1, title: 'Hero', meta: 'Systems · Websites' },
  { id: 'work', number: 2, title: 'Work', meta: `${caseStudies.length} case studies` },
  { id: 'services', number: 3, title: 'Services', meta: `${services.length} services` },
  { id: 'process', number: 4, title: 'Process & FAQ', meta: `${phases.length} steps` },
  { id: 'contact', number: 5, title: 'About · Contact', meta: 'PH · UTC+8' },
];

export function homeSheet(id: string): HomeSheet {
  const sheet = homeSheets.find((s) => s.id === id);
  if (!sheet) throw new Error(`No homepage sheet: ${id}`);
  return sheet;
}

/** A sheet's own heading, one size for every sheet after the hero. */
export const sheetHeading = 'font-wide text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-none font-medium tracking-[-0.03em]';
