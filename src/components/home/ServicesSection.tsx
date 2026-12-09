import Link from 'next/link';
import { projects } from '@/data/projects';
import { services, stackStops } from '@/data/services';
import { slabSide } from '@/lib/scroll-index/lines';
import { Section } from './Section';
import lines from './Lines.module.css';

const exampleHref = (slug: string) => projects.find((p) => p.slug === slug)?.caseStudy ?? `/work#work-${slug}`;
const titleOf = (slug: string) => projects.find((p) => p.slug === slug)!.title;

/**
 * The four services as lines: the one crossing the band fills, the page takes its lead project's
 * colours and the slab shows that project. Each says what it covers and links its two examples.
 */
export function ServicesSection() {
  return (
    <Section id="services" label="Services" meta={`${services.length} services`} title="What I build" lead={`service:${services[0].id}`} slab={slabSide.services}>
      <ol className={lines.list}>
        {services.map((service) => (
          <li key={service.id} data-line={`service:${service.id}`} className={lines.line}>
            <h3 data-line-name data-text={service.name} className={lines.name}>
              {service.name}
            </h3>
            <div data-line-details className={lines.details}>
              <p>{service.description}</p>
              <p className={lines.mono}>
                Covers {stackStops[service.span[0]]} <span aria-hidden>→</span>
                <span className="sr-only">to</span> {stackStops[service.span[1]]}
              </p>
              <p className={lines.mono}>
                Examples:{' '}
                {service.examples.map((slug, i) => (
                  <span key={slug}>
                    {i > 0 && ', '}
                    <Link href={exampleHref(slug)}>{titleOf(slug)}</Link>
                  </span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
