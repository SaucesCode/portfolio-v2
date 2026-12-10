import { caseStudies, featuredSoftware, featuredWebsite, projects } from '@/data/projects';
import { site } from '@/data/site';
import { openInquiry } from '../inquiry/open';
import type { AskAction } from '@/lib/ask/gemini';
import type { SectionId } from '@/lib/site-knowledge';

const sectionLabels: Record<SectionId, string> = {
  work: 'the work',
  services: 'services',
  process: 'how working together goes',
  about: 'about James',
  contact: 'contact details',
};

/** The words on each action's button. */
export function actionLabel(action: AskAction): string {
  switch (action.type) {
    case 'show_section':
      return `Show ${sectionLabels[action.id]}`;
    case 'focus_demo':
      return action.id === 'software' ? 'Try the software demo' : 'Try the website demo';
    case 'open_project':
      return `Open ${projects.find((p) => p.slug === action.slug)?.title ?? 'the project'}`;
    case 'draft_inquiry':
      return `Email ${site.name.split(' ')[0]} about this`;
  }
}

/** Each demo lives in its case study, in the section after the introduction. */
const demoHref = (id: 'software' | 'web') => `${id === 'software' ? featuredSoftware.caseStudy : featuredWebsite.caseStudy}#try`;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Runs an action on the current page, or navigates to the page it belongs to. */
export function runAction(action: AskAction, onHome: boolean, push: (href: string) => void): void {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
  };
  switch (action.type) {
    case 'show_section':
      if (action.id === 'work') return onHome ? scrollTo('index') : push('/#index');
      return onHome ? scrollTo(action.id) : push(`/#${action.id}`);
    case 'focus_demo':
      return push(demoHref(action.id));
    case 'open_project': {
      const study = caseStudies.find((p) => p.slug === action.slug);
      if (study) return push(study.caseStudy);
      // On the homepage the index opens it in place; changing the hash is what it listens for.
      if (onHome) window.location.hash = `work-${action.slug}`;
      else push(`/#work-${action.slug}`);
      return;
    }
    case 'draft_inquiry':
      return openInquiry(action.summary);
  }
}
