import { AboutContactSheet } from '@/components/home/AboutContactSheet';
import { LegacyHash } from '@/components/home/LegacyHash';
import { ProcessSheet } from '@/components/home/ProcessSheet';
import { ServicesSheet } from '@/components/home/ServicesSheet';
import { WorkSheet } from '@/components/home/WorkSheet';
import { Intro } from '@/components/Intro';
import sheetStyles from '@/components/sheet/Sheet.module.css';
import { SitePills } from '@/components/pills/SitePills';
import { SkipLink } from '@/components/SkipLink';
import { categoryLabels, projects } from '@/data/projects';
import { site } from '@/data/site';
import { getBaseUrl } from '@/lib/seo';
import { cn } from '@/lib/utils';

const baseUrl = getBaseUrl();

const workList = {
  '@type': 'ItemList',
  '@id': `${baseUrl}/#work`,
  name: `Software and websites by ${site.name}`,
  itemListElement: projects.map((project, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: {
      '@type': project.category === 'software' ? 'SoftwareApplication' : 'CreativeWork',
      name: project.title,
      description: project.summary,
      genre: categoryLabels[project.category],
      url: project.links[0].href,
      image: `${baseUrl}${project.poster.src}`,
      dateCreated: String(project.year),
      creator: { '@id': `${baseUrl}/#person` },
      sameAs: project.links.map((link) => link.href),
      ...(project.category === 'software' && { applicationCategory: 'BusinessApplication' }),
    },
  })),
};

/** The homepage is the profile page of the person declared in the root layout, listing their work. */
const homeJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfilePage',
      '@id': `${baseUrl}/#profile`,
      url: `${baseUrl}/`,
      mainEntity: { '@id': `${baseUrl}/#person` },
      isPartOf: { '@id': `${baseUrl}/#website` },
      hasPart: { '@id': `${baseUrl}/#work` },
      inLanguage: 'en',
    },
    workList,
  ],
};

export default function HomePage() {
  return (
    <>
      <SkipLink />
      <SitePills onHome />
      <main id="main-content" className={cn(sheetStyles.sheetGround, sheetStyles.sheetSet)}>
        <Intro />
        <WorkSheet />
        <ServicesSheet />
        <ProcessSheet />
        <AboutContactSheet />
      </main>
      <LegacyHash />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
