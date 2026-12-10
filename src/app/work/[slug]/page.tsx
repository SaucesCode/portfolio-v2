import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { caseMeta } from '@/cases';
import { Home } from '@/components/home/Home';
import { getCaseStudy } from '@/data/projects';
import { caseStudyJsonLd, caseStudyMetadata } from '@/lib/case-study';

interface Props {
  params: Promise<{ slug: string }>;
}

/** Only the case studies that exist have an address; any other /work/… is not found. */
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(caseMeta).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const meta = caseMeta[slug];
  if (!meta) return {};
  return caseStudyMetadata(getCaseStudy(slug), meta.copy);
}

/** A case study's own address: the homepage, with that study open in the index from the first paint. */
export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const meta = caseMeta[slug];
  if (!meta) notFound();
  const project = getCaseStudy(slug);
  return <Home openCase={slug} caseJsonLd={caseStudyJsonLd(project, meta.copy, meta.entity)} />;
}
