import { services, stackStops } from '@/data/services';
import { SpecTable } from '../sheet/SpecTable';
import { Section } from './Section';

const rows = services.map((service) => ({
  label: service.id,
  value: (
    <>
      <span className="block font-semibold">{service.name}</span>
      <span className="mt-1 block max-w-[60ch] text-graphite">{service.description}</span>
      <span className="mt-2 block font-mono text-[0.75rem] tracking-[0.08em] text-graphite uppercase">
        Covers {stackStops[service.span[0]]} <span aria-hidden>→</span>
        <span className="sr-only">to</span> {stackStops[service.span[1]]}
      </span>
    </>
  ),
}));

/** The four services as a spec table, each with the stretch of the stack it covers. */
export function ServicesSection() {
  return (
    <Section id="services" label="Services" meta={`${services.length} services`} title="What I build">
      <div className="mt-10 lg:grid lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8 lg:col-start-5">
          <SpecTable rows={rows} />
        </div>
      </div>
    </Section>
  );
}
