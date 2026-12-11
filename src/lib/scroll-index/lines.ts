import type { CaseContent } from '@/cases/types';
import { projects, type Project, type Shot } from '@/data/projects';
import { phases } from '@/data/terms';
import { services } from '@/data/services';

export interface Palette {
  bg: string;
  ink: string;
}

export type SectionId = 'index' | 'services' | 'process' | 'about' | 'contact';

export type Side = 'left' | 'right';

/**
 * Which side of the page the slab stands on, from tablet width, while a section holds the active
 * line. It changes sides from section to section, and each section's text reads on the other side.
 */
export const slabSide: Record<SectionId, Side> = { index: 'right', services: 'left', process: 'right', about: 'left', contact: 'left' };

/** What the slab shows while a line is active. */
export type LineFace =
  | { kind: 'project'; slug: string }
  | { kind: 'shot'; slug: string; shot: Shot; alt: string; fit?: 'cover' | 'contain' }
  | { kind: 'step'; index: number }
  | { kind: 'github' }
  | { kind: 'contact' };

/** Anything on the homepage that can be the active line: it sets the page's colours and the slab's face. */
export interface Line {
  key: string;
  section: SectionId;
  /** Decides which way the slab turns: forward for a later line, back for an earlier one. */
  order: number;
  palette: Palette;
  face: LineFace;
}

/** The process walks the page from warm paper toward the closing dark; ink turns light from the fourth step. */
export const processPalettes: Palette[] = [
  { bg: '#ebe6dc', ink: '#1d1a16' },
  { bg: '#d9d0c1', ink: '#1d1a16' },
  { bg: '#b9ad9a', ink: '#14120f' },
  { bg: '#4a443c', ink: '#ece6da' },
  { bg: '#2a2723', ink: '#e9e3d7' },
];

/** About and Contact: always dark, in both colour schemes. */
export const closingPalette: Palette = { bg: '#141619', ink: '#e3e4df' };

/** How strongly a line's details show while another line is active. Every palette passes 4.5:1 at this. */
export const REST_OPACITY = 0.7;

const projectBySlug = (slug: string) => {
  const project = projects.find((p) => p.slug === slug);
  if (!project) throw new Error(`No project: ${slug}`);
  return project;
};

export function indexLine(project: Project): Line {
  return {
    key: `project:${project.slug}`,
    section: 'index',
    order: projects.indexOf(project),
    palette: project.index,
    face: { kind: 'project', slug: project.slug },
  };
}

/** While a case study is read, its line is the chapter: the page keeps its colours, the slab shows the chapter's picture. */
export function chapterLine(project: Project, chapter: number, face: CaseContent['hero']): Line {
  return {
    key: `case:${project.slug}:${chapter}`,
    section: 'index',
    order: projects.indexOf(project) + chapter / 100,
    palette: project.index,
    face: { kind: 'shot', slug: project.slug, shot: face.shot, alt: face.alt, fit: face.fit },
  };
}

/** Every line below the index, in page order. */
export const pageLines: Line[] = [
  ...services.map(
    (service, i): Line => ({
      key: `service:${service.id}`,
      section: 'services',
      order: 100 + i,
      palette: projectBySlug(service.lead).index,
      face: { kind: 'project', slug: service.lead },
    }),
  ),
  ...phases.map(
    (_, i): Line => ({ key: `step:${i}`, section: 'process', order: 110 + i, palette: processPalettes[i], face: { kind: 'step', index: i } }),
  ),
  { key: 'about', section: 'about', order: 120, palette: closingPalette, face: { kind: 'github' } },
  { key: 'contact', section: 'contact', order: 121, palette: closingPalette, face: { kind: 'contact' } },
];

const allLines = new Map([...projects.map(indexLine), ...pageLines].map((line) => [line.key, line]));

export function lineByKey(key: string): Line | undefined {
  return allLines.get(key);
}

/** The colours the menu takes while a destination is pointed at; Work and Home keep the index's. */
export function menuPalette(dest: 'home' | 'work' | 'services' | 'process' | 'about' | 'contact', indexPalette: Palette): Palette {
  if (dest === 'services') return projectBySlug(services[0].lead).index;
  if (dest === 'process') return processPalettes[0];
  if (dest === 'about' || dest === 'contact') return closingPalette;
  return indexPalette;
}
