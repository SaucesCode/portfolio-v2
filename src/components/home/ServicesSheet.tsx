import { services, stackStops } from '@/data/services';
import { Sheet } from '../sheet/Sheet';
import { SpecTable } from '../sheet/SpecTable';
import { homeSheet, sheetHeading } from './sheets';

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

/** Sheet 03: the four services as a spec table, each with the stretch of the stack it covers. */
export function ServicesSheet() {
  return (
    <Sheet {...homeSheet('services')}>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        <h2 className={`${sheetHeading} lg:col-span-4`}>What I build</h2>
        <div className="lg:col-span-8 lg:col-start-5">
          <SpecTable rows={rows} />
        </div>
      </div>
    </Sheet>
  );
}
