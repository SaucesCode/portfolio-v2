import { caseContents } from '@/cases';
import { caseStudies } from '@/data/projects';
import { caseStudyText } from './case-text';
import { siteKnowledge } from './site-knowledge';

/**
 * The site map from llms.txt, then every case study in full, chapter by chapter, from the same
 * content the index shows. Served as /llms-full.txt and read by the assistant.
 */
export function fullKnowledge(baseUrl: string): string {
  const studies = caseStudies.map((project) => caseStudyText(project, caseContents[project.slug], baseUrl));
  return `${siteKnowledge(baseUrl)}
# Case studies in full

${studies.join('\n\n')}
`;
}
