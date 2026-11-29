import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { caseStudies, projects } from '@/data/projects';
import { ButtonLink } from '../ButtonLink';
import { Morph, morphName } from '../Morph';
import { DimensionLine } from '../sheet/DimensionLine';
import { Sheet } from '../sheet/Sheet';
import { homeSheet, sheetHeading } from './sheets';
import styles from './WorkSheet.module.css';

const others = projects.filter((project) => !project.caseStudy);
const years = caseStudies.map((project) => project.year);
const span = Math.min(...years) === Math.max(...years) ? `${years[0]}` : `${Math.min(...years)}–${Math.max(...years)}`;

const callout = (position: number) => String(position).padStart(2, '0');

/**
 * Sheet 02. The case studies lie on the sheet as tilted plates, each a small stack of drawings like
 * the hero's. Pointing at one lifts it; following it carries the plate into its case study's hero.
 * The rest of the work is a list that leads to its entry on the work page.
 */
export function WorkSheet() {
  return (
    <Sheet {...homeSheet('work')}>
      <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2 className={`${sheetHeading} lg:col-span-6`}>Selected work</h2>
        <div className="lg:col-span-5 lg:col-start-8">
          <DimensionLine label={`${caseStudies.length} case studies · ${span}`} />
        </div>
      </div>

      <ul className={styles.plates}>
        {caseStudies.map((project, index) => (
          <li key={project.slug}>
            <Link href={project.caseStudy} className={styles.project}>
              <span className={styles.stage}>
                <span className={styles.stack} data-plate>
                  <span className={styles.shadow} />
                  <span className={styles.under} />
                  <span className={styles.under} />
                  <Morph name={morphName(project.slug)}>
                    <span className={styles.plate}>
                      <Image
                        src={project.poster.src}
                        width={project.poster.width}
                        height={project.poster.height}
                        sizes="(min-width: 1360px) 200px, (min-width: 1024px) 15vw, (min-width: 480px) 32vw, 64vw"
                        alt=""
                      />
                    </span>
                  </Morph>
                </span>
              </span>
              <span className={styles.label}>
                <span className={styles.callout} aria-hidden>
                  {callout(index + 1)}
                </span>
                <h3 className={styles.title}>
                  {project.title}
                  <ArrowRight aria-hidden size={18} strokeWidth={2.25} />
                </h3>
                <span className={styles.medium}>
                  {project.medium}, {project.year}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className={styles.more}>
        <h3 className="font-semiwide text-[0.9375rem] font-semibold tracking-[0.01em] text-graphite">More projects</h3>
        <ul className={styles.list}>
          {others.map((project, index) => (
            <li key={project.slug}>
              <Link href={`/work#work-${project.slug}`} className={styles.row}>
                <span className={styles.callout} aria-hidden>
                  {callout(caseStudies.length + index + 1)}
                </span>
                <span className={styles.rowTitle}>{project.title}</span>
                <span className={styles.medium}>
                  {project.medium}, {project.year}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <ButtonLink href="/work" variant="outline" className="mt-8">
          All work
        </ButtonLink>
      </div>
    </Sheet>
  );
}
