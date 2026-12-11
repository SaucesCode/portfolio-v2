import { AboutContactSection } from '@/components/home/AboutContactSection';
import { ActiveLineProvider } from '@/components/home/ActiveLine';
import { GithubFace, githubFaceLabel } from '@/components/home/GithubFace';
import { LegacyHash } from '@/components/home/LegacyHash';
import { ProcessSection } from '@/components/home/ProcessSection';
import { ServicesSection } from '@/components/home/ServicesSection';
import { ProjectIndex } from '@/components/index/ProjectIndex';
import { caseContents } from '@/cases';
import { SiteNav } from '@/components/nav/SiteNav';
import { SkipLink } from '@/components/SkipLink';
import { categoryLabels, projects } from '@/data/projects';
import { site } from '@/data/site';
import { terms } from '@/data/terms';
import { getContributions, type Contributions } from '@/lib/github/contributions';
import { jsonLdScript } from '@/lib/case-study';
import { chapterLine } from '@/lib/scroll-index/lines';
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
    {
      '@type': 'FAQPage',
      '@id': `${baseUrl}/#faq`,
      url: `${baseUrl}/#process`,
      inLanguage: 'en',
      mainEntity: terms.map((term) => ({
        '@type': 'Question',
        name: term.question,
        acceptedAnswer: { '@type': 'Answer', text: term.body },
      })),
    },
  ],
};

/** The year on GitHub, or nothing when it has never loaded; a failed daily refresh keeps the last one. */
async function loadContributions(): Promise<Contributions | null> {
  try {
    return await getContributions();
  } catch (error) {
    console.error('GitHub contributions unavailable; About shows the profile link instead.', error);
    return null;
  }
}

interface Props {
  /** The case study whose address this is, open from the first paint. */
  openCase?: string;
  /** Structured data for that case study, after the homepage's own. */
  caseJsonLd?: unknown;
}

/** The homepage: the index of every project, then Services, Process, About and Contact. */
export async function Home({ openCase, caseJsonLd }: Props) {
  const contributions = await loadContributions();
  const github = { node: <GithubFace data={contributions} />, label: githubFaceLabel(contributions) };
  const study = openCase ? projects.find((p) => p.slug === openCase) : undefined;
  const opening = study && caseContents[study.slug] ? chapterLine(study, 0, caseContents[study.slug].hero) : undefined;
  return (
    <>
      <SkipLink />
      <ActiveLineProvider faces={{ github }} nav={<SiteNav onHome />} initialLine={opening}>
        <ProjectIndex cases={caseContents} initialCase={openCase} />
        <ServicesSection />
        <ProcessSection />
        <AboutContactSection />
      </ActiveLineProvider>
      <LegacyHash />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c') }}
      />
      {caseJsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(caseJsonLd)} /> : null}
    </>
  );
}
