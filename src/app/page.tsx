import { AboutContactSection } from '@/components/home/AboutContactSection';
import { ActiveLineProvider } from '@/components/home/ActiveLine';
import { LegacyHash } from '@/components/home/LegacyHash';
import { ProcessSection } from '@/components/home/ProcessSection';
import { ServicesSection } from '@/components/home/ServicesSection';
import { ProjectIndex } from '@/components/index/ProjectIndex';
import { SitePills } from '@/components/pills/SitePills';
import { SkipLink } from '@/components/SkipLink';
import { categoryLabels, projects } from '@/data/projects';
import { site } from '@/data/site';
import { getBaseUrl } from '@/lib/seo';

const baseUrl = getBaseUrl();

const workList = {
  '@type': 'ItemList',
  '@id': `${baseUrl}/#index`,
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
      hasPart: { '@id': `${baseUrl}/#index` },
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
      <ActiveLineProvider faces={{ github: null }}>
        <ProjectIndex />
        <ServicesSection />
        <ProcessSection />
        <AboutContactSection />
      </ActiveLineProvider>
      <LegacyHash />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c') }}
      />
    </>
  );
}
