import { inquiryHref, site } from '@/data/site';
import { ButtonLink } from './ButtonLink';
import { HeroShowcase } from './HeroShowcase';
import { homeSheet } from './home/sheets';
import { Sheet } from './sheet/Sheet';

export function Intro() {
  return (
    <Sheet {...homeSheet('top')} density="compact">
      <div className="overflow-x-clip pb-8 sm:pb-12 lg:pb-16">
        <HeroShowcase>
          <p className="mt-6 max-w-[40ch] text-[1.0625rem] leading-relaxed text-pretty sm:text-lg lg:mt-0">
            I’m {site.name}, a full-stack software engineer. I design and build custom applications, business
            systems, WordPress sites and websites, from the database to the last pixel.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink href="#work" icon="down">
              Explore my work
            </ButtonLink>
            <ButtonLink href={inquiryHref} variant="outline" icon="mail" inquiry>
              Start a project
            </ButtonLink>
          </div>
        </HeroShowcase>
      </div>
    </Sheet>
  );
}
