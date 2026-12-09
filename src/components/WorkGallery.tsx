import Image from 'next/image';
import { MoveVertical } from 'lucide-react';
import type { Project } from '@/data/projects';
import { CaseStudyLink } from './CaseStudyLink';
import { ExternalLink } from './ExternalLink';
import { ProjectDialog } from './ProjectDialog';
import styles from './WorkGallery.module.css';

type Kind = 'software' | 'website' | 'other';

const kindOf = (project: Project): Kind =>
  project.captures ? 'website' : project.category === 'software' ? 'software' : 'other';

interface PosterProps {
  project: Project;
  /** Overrides the card-sized `sizes` for posters drawn smaller. */
  sizes?: string;
  /** For posters in the first screen, so they do not wait for lazy loading. */
  eager?: boolean;
}

/** The screenshot, matted when it is not 16:10, with an optional action chip resting on its lower edge. */
function PosterFrame({ project, sizes, eager, chip }: PosterProps & { chip?: { icon: typeof MoveVertical; label: string } }) {
  const contain = project.posterFit === 'contain';
  const Icon = chip?.icon;
  return (
    <span className={styles.frame} data-kind={kindOf(project)} data-fit={contain ? 'contain' : 'cover'} data-morph>
      <Image
        src={project.poster.src}
        width={project.poster.width}
        height={project.poster.height}
        sizes={sizes ?? (contain ? '(min-width: 1024px) 18vw, 40vw' : '(min-width: 1024px) 56vw, (min-width: 768px) 48vw, 92vw')}
        loading={eager ? 'eager' : undefined}
        alt={`${project.title}${contain ? ' interface' : ' homepage'}`}
      />
      {chip && Icon && (
        <span className={styles.chip}>
          {chip.label}
          <span className={styles.knob} aria-hidden>
            <Icon size={15} strokeWidth={2.25} />
            <Icon size={15} strokeWidth={2.25} />
          </span>
        </span>
      )}
    </span>
  );
}

export function PosterAction(props: PosterProps) {
  if (props.project.captures) {
    return (
      <ProjectDialog project={props.project}>
        <span className="group block">
          <PosterFrame {...props} chip={{ icon: MoveVertical, label: 'View the full page' }} />
        </span>
      </ProjectDialog>
    );
  }
  return <PosterFrame {...props} />;
}

/** A project's label: title, medium and year, summary, provenance and links. */
export function ProjectLabel({ project }: { project: Project }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3
          id={`tile-${project.slug}`}
          className="font-semiwide text-[1.375rem] leading-tight font-semibold tracking-[-0.015em] sm:text-2xl"
        >
          {project.title}
        </h3>
        <p className="text-[0.9375rem] text-graphite">
          {project.medium}, {project.year}
        </p>
      </div>
      <p className="mt-2 max-w-[52ch]">{project.summary}</p>
      <div className="mt-3 flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between lg:gap-x-6">
        <p className="max-w-[48ch] text-[0.875rem] leading-snug text-graphite lg:pt-2.5">
          {project.provenance}.{project.note ? ` ${project.note}` : ''}
        </p>
        <p className="flex flex-wrap gap-x-5">
          <CaseStudyLink project={project} />
          {project.links.map((link) => (
            <ExternalLink key={link.href} href={link.href}>
              {link.label}
            </ExternalLink>
          ))}
        </p>
      </div>
    </>
  );
}
