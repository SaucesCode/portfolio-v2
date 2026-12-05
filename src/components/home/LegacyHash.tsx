'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { featuredSoftware, featuredWebsite } from '@/data/projects';

/** Where links to the old homepage's sections now lead. */
const moved: Record<string, string> = {
  '#work': '#index',
  '#featured': '#index',
  [`#${featuredSoftware.slug}`]: `${featuredSoftware.caseStudy}#tour`,
  [`#${featuredWebsite.slug}`]: `${featuredWebsite.caseStudy}#preview`,
};

/** Sends links shared before the index (such as /#work or /#featured) to where that content lives now. */
export function LegacyHash() {
  const router = useRouter();

  useEffect(() => {
    const follow = () => {
      const target = moved[window.location.hash];
      if (!target) return;
      if (target.startsWith('#')) {
        history.replaceState(history.state, '', target);
        document.getElementById(target.slice(1))?.scrollIntoView({ block: 'start' });
      } else {
        router.replace(target);
      }
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [router]);

  return null;
}
