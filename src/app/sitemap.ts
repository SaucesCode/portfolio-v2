import type { MetadataRoute } from 'next';
import { caseStudies } from '@/data/projects';
import { getBaseUrl } from '@/lib/seo';

// Only routes that exist: the homepage, which lists all the work, and the case studies in the project registry.
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  // The homepage holds every study, so it changes whenever the newest one does.
  const updated = caseStudies.map((project) => project.caseStudyDates.updated).sort().at(-1);
  return [
    { url: `${baseUrl}/`, lastModified: updated, changeFrequency: 'monthly', priority: 1 },
    ...caseStudies.map((project) => ({
      url: `${baseUrl}${project.caseStudy}`,
      lastModified: project.caseStudyDates.updated,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
