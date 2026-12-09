'use client';

import { forwardRef } from 'react';
import type { Project } from '@/data/projects';
import { ExternalLink } from '../ExternalLink';
import styles from './ProjectPanel.module.css';

interface Props {
  project: Project;
  onReturn: () => void;
  onNext: () => void;
}

/** A project without a case study, opened in place beside the slab: what it is, where it comes from, and its links. */
export const ProjectPanel = forwardRef<HTMLButtonElement, Props>(function ProjectPanel({ project, onReturn, onNext }, returnRef) {
  const titleId = `panel-${project.slug}`;
  return (
    <section role="region" aria-labelledby={titleId} aria-live="polite" className={styles.panel} data-panel>
      <h2 id={titleId} className={styles.title}>
        {project.title}
      </h2>
      <dl className={styles.facts}>
        <dt>Type</dt>
        <dd>{project.medium}</dd>
        <dt>Where from</dt>
        <dd>{project.provenance}</dd>
        <dt>Year</dt>
        <dd>{project.year}</dd>
      </dl>
      <p className={styles.summary}>{project.summary}</p>
      {project.note && <p className={styles.note}>{project.note}</p>}
      <ul className={styles.links}>
        {project.links.map((link) => (
          <li key={link.href}>
            <ExternalLink href={link.href}>{link.label}</ExternalLink>
          </li>
        ))}
      </ul>
      <div className={styles.controls}>
        <button ref={returnRef} type="button" className={styles.pill} onClick={onReturn}>
          <span aria-hidden>/</span>Return
        </button>
        <button type="button" className={styles.pill} onClick={onNext}>
          Next <span aria-hidden>→</span>
        </button>
      </div>
    </section>
  );
});
