import type { Metadata } from 'next';
import Link from 'next/link';
import { Contact } from '@/components/Contact';
import { DimensionLine } from '@/components/sheet/DimensionLine';
import { Sheet } from '@/components/sheet/Sheet';
import sheetStyles from '@/components/sheet/Sheet.module.css';
import { SpecTable } from '@/components/sheet/SpecTable';
import { PosterAction, ProjectLabel } from '@/components/WorkGallery';
import { caseStudies, projects } from '@/data/projects';
import { site } from '@/data/site';
import { jsonLdScript } from '@/lib/case-study';
import { getBaseUrl } from '@/lib/seo';
import { socialImageAlt, socialImageSize } from '@/lib/social-image';

const others = projects.filter((project) => !project.caseStudy);
const ordered = [...caseStudies, ...others];

const years = projects.map((project) => project.year);
const span = `${Math.min(...years)}–${Math.max(...years)}`;

const callout = (position: number) => String(position).padStart(2, '0');

const title = 'Work';
const description = `Software and websites by ${site.name}, a full-stack software engineer in the ${site.country}. Case studies first, then concept builds, browser extensions and personal tools, each with where it comes from and where to see it live.`;

// Setting openGraph and twitter here replaces the root layout's, images included, so the site's
// shared social images are named again.
const socialImage = (path: string) => [{ url: path, ...socialImageSize, alt: socialImageAlt }];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/work' },
  openGraph: {
    type: 'website',
    url: '/work',
    siteName: site.name,
    title: `${title} | ${site.name}`,
    description,
    images: socialImage('/opengraph-image'),
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | ${site.name}`,
    description,
    images: socialImage('/twitter-image'),
  },
};

const baseUrl = getBaseUrl();
const url = `${baseUrl}/work`;

/** The page collects the work of the person declared in the root layout, case studies first. */
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${url}#page`,
      url,
      name: `Work by ${site.name}`,
      description,
      author: { '@id': `${baseUrl}/#person` },
      isPartOf: { '@id': `${baseUrl}/#website` },
      mainEntity: { '@id': `${url}#projects` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    {
      '@type': 'ItemList',
      '@id': `${url}#projects`,
      name: `Software and websites by ${site.name}`,
      numberOfItems: ordered.length,
      itemListElement: ordered.map((project, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: project.title,
        url: project.caseStudy ? `${baseUrl}${project.caseStudy}` : `${url}#work-${project.slug}`,
      })),
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Work', item: url },
      ],
    },
  ],
};

const legend = [
  { label: 'Concept', value: 'Made for a fictional brand' },
  { label: 'Personal', value: 'My own products and tools' },
];

const groupTitle = 'font-semiwide text-[clamp(1.5rem,1.25rem+1vw,2.25rem)] leading-tight font-semibold tracking-[-0.02em]';
const calloutClass = 'font-mono text-[0.75rem] tracking-[0.08em] text-signal';

function GroupHeading({ id, children, first, last }: { id: string; children: string; first: number; last: number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-4">
      <h2 id={id} className={groupTitle}>
        {children}
      </h2>
      <p aria-hidden className="font-mono text-[0.75rem] tracking-[0.08em] text-graphite">
        {callout(first)}–{callout(last)}
      </p>
    </div>
  );
}

export default function WorkPage() {
  return (
    <>
      <main id="main-content" className={sheetStyles.sheetGround}>
        <Sheet id="work" number={1} title="Work" meta={`${projects.length} PROJECTS`}>
          <header className="grid gap-10 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-7">
              <nav aria-label="Breadcrumb">
                <ol className="flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-graphite">
                  <li>
                    <Link href="/" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline">
                      Home
                    </Link>
                  </li>
                  <li aria-hidden>/</li>
                  <li aria-current="page" className="font-medium text-ink">
                    Work
                  </li>
                </ol>
              </nav>
              <h1 className="font-wide mt-4 text-[min(clamp(3.5rem,2rem+6vw,7.5rem),22vw)] leading-[0.9] font-medium tracking-[-0.045em]">
                Work
              </h1>
              <p className="mt-6 max-w-[44ch] text-[clamp(1.125rem,1rem+0.5vw,1.375rem)] leading-[1.4]">
                Software, websites and the occasional experiment. The ones with written case studies come first; the
                rest follow with where each one comes from and where to see it.
              </p>
            </div>
            <div className="lg:col-span-4 lg:col-start-9 lg:self-end">
              <p className="font-mono text-[0.75rem] tracking-[0.08em] text-graphite uppercase">Legend</p>
              <div className="mt-3">
                <SpecTable rows={legend} />
              </div>
            </div>
          </header>

          <div className="mt-12 sm:mt-16">
            <DimensionLine label={`${projects.length} projects · ${span}`} />
          </div>

          <section aria-labelledby="case-studies-title" className="mt-12 sm:mt-16">
            <GroupHeading id="case-studies-title" first={1} last={caseStudies.length}>
              Case studies
            </GroupHeading>
            <ul className="mt-10 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:gap-x-10 lg:gap-y-20">
              {caseStudies.map((project, index) => (
                <li key={project.slug} data-category={project.category}>
                  <article id={`work-${project.slug}`} aria-labelledby={`tile-${project.slug}`} className="scroll-mt-24">
                    <PosterAction
                      project={project}
                      sizes="(min-width: 1360px) 620px, (min-width: 768px) 44vw, 92vw"
                      eager={index < 2}
                    />
                    <p aria-hidden className={`${calloutClass} mt-5 sm:mt-6`}>
                      {callout(index + 1)}
                    </p>
                    <div className="mt-2">
                      <ProjectLabel project={project} />
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="more-projects-title" className="mt-20 sm:mt-28">
            <GroupHeading id="more-projects-title" first={caseStudies.length + 1} last={ordered.length}>
              More projects
            </GroupHeading>
            <ul>
              {others.map((project, index) => (
                <li key={project.slug} data-category={project.category} className="border-b border-rule last:border-b-0">
                  <article
                    id={`work-${project.slug}`}
                    aria-labelledby={`tile-${project.slug}`}
                    className="grid scroll-mt-24 gap-x-6 gap-y-5 py-8 sm:py-10 md:grid-cols-12"
                  >
                    <p aria-hidden className={`${calloutClass} md:col-span-1 md:pt-2`}>
                      {callout(caseStudies.length + index + 1)}
                    </p>
                    {project.tier !== 'list' && (
                      <div className="max-md:-order-1 md:col-span-6 md:col-start-2 lg:col-span-4 lg:col-start-9 lg:row-start-1">
                        <PosterAction project={project} sizes="(min-width: 1360px) 400px, (min-width: 1024px) 30vw, (min-width: 768px) 46vw, 92vw" />
                      </div>
                    )}
                    <div className="md:col-span-11 md:col-start-2 lg:col-span-7 lg:col-start-2 lg:row-start-1">
                      <ProjectLabel project={project} />
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        </Sheet>
      </main>
      <Contact />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
    </>
  );
}
