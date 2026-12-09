import { projects, type Project } from '@/data/projects';
import { morphName } from '../Morph';
import type { SlabFace } from './Slab';

/** "Personal project, built for…" and "Concept build for a fictional…" shorten to their first words. */
const shortProvenance = (project: Project) => project.provenance.split(/,| for /)[0];

export const metaOf = (project: Project, i = projects.indexOf(project)) =>
  `${String(i + 1).padStart(2, '0')} · ${project.medium} · ${shortProvenance(project)} · ${project.year}`;

export const frontFace = (project: Project): SlabFace => ({ shot: project.poster, alt: `${project.title}, ${project.medium.toLowerCase()}`, fit: project.posterFit });
export const backFace = (project: Project): SlabFace =>
  project.slabBack ? { shot: project.slabBack, alt: `${project.title}, another screen` } : frontFace(project);
/** The shared name and the case study it leads to, for a project that has one. */
export const morphFor = (slug: string) => {
  const href = projects.find((p) => p.slug === slug)?.caseStudy;
  return href ? { name: morphName(slug), href } : undefined;
};
export const warmFaces = projects.flatMap((p) => (p.slabBack ? [frontFace(p), backFace(p)] : [frontFace(p)]));
