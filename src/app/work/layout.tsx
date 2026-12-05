import { SitePills } from '@/components/pills/SitePills';
import { SkipLink } from '@/components/SkipLink';

/** Case studies share the site pills; each page closes with its own contact footer. */
export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <SitePills onHome={false} />
      {children}
    </>
  );
}
