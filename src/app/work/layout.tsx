import { SiteNav } from '@/components/nav/SiteNav';
import { SkipLink } from '@/components/SkipLink';

/** Case studies share the site navigation; each page closes with its own contact footer. */
export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteNav onHome={false} />
      {children}
    </>
  );
}
