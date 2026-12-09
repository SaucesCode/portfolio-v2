import { inquiryHref, site } from '@/data/site';
import { slabSide } from '@/lib/scroll-index/lines';
import { CopyEmail } from '../CopyEmail';
import { ExternalLink } from '../ExternalLink';
import { ContactChoices } from './ContactChoices';
import lines from './Lines.module.css';
import { Section } from './Section';

/**
 * The closing stretch, always dark: About is a line (the slab shows the last year on GitHub), then
 * the way to start a project. It ends the page, so it also carries the colophon.
 */
export function AboutContactSection() {
  return (
    <Section id="closing" label="About · Contact" meta="PH · UTC+8" titleId="contact-title" tone="closing" lead="about" slab={slabSide.about}>
      <div className="mt-10 grid gap-14">
        <section id="about" aria-labelledby="about-title" data-line="about" className={lines.line}>
          <h2 id="about-title" data-line-name data-text="About me" className={lines.name}>
            About me
          </h2>
          <div data-line-details className={lines.details}>
            <p className="max-w-[38ch] text-[clamp(1.1875rem,1.1rem+0.4vw,1.375rem)] leading-snug text-pretty">
              I like building software that’s actually useful to someone. What I enjoy most is the building itself:
              watching a project go from a plan to something real, piece by piece, until the moment it works. That
              moment, when a sale goes through, a page loads properly on a phone, or the numbers add up, is the part I
              never get tired of.
            </p>
            <p data-availability className="flex items-center gap-2.5 text-[0.9375rem] text-graphite">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-signal" />
              {site.availability}
            </p>
            <p className="max-w-[52ch]">
              I’m {site.name}, a full-stack software engineer based in the {site.country}. I work across the whole
              stack: data models and APIs in Django and Node, interfaces in React and Next.js, and WordPress themes in
              PHP.
            </p>
          </div>
        </section>

        <div id="contact" data-line="contact" className={lines.line}>
          <h2 id="contact-title" data-line-name data-text="Have something to build?" className={lines.name}>
            Have something to build?
          </h2>
          <div data-line-details className={lines.details}>
            <p className="max-w-[42ch] text-lg leading-relaxed">
              Tell me what you need: a web application, a system for your team, a WordPress site or a redesign. A few
              sentences is enough to start.
            </p>
            <ContactChoices />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 [--copy-bg:var(--chalk)] [--copy-fg:var(--ink)]">
              <a
                href={inquiryHref}
                className="inline-flex min-h-11 items-center font-medium break-all underline decoration-1 underline-offset-4 decoration-[color-mix(in_srgb,currentColor_35%,transparent)] transition-colors duration-[var(--dur-micro)] hover:decoration-current sm:break-normal"
              >
                {site.email}
              </a>
              <CopyEmail email={site.email} />
            </div>
          </div>
        </div>
      </div>

      {/* The colophon reads as part of Contact: landing at the very end keeps Contact the line. */}
      <footer data-line-lead="contact" className="mt-16 flex flex-col gap-4 border-t border-rule pt-6 text-[0.9375rem] sm:flex-row sm:items-center sm:justify-between">
        <p className="flex flex-wrap gap-x-6">
          <ExternalLink href={site.linkedin}>LinkedIn</ExternalLink>
          <ExternalLink href={site.github}>GitHub ({site.githubHandle})</ExternalLink>
        </p>
        <p className="max-w-[60ch] text-graphite">
          © {new Date().getFullYear()} {site.name}. Screenshots are captures of the projects shown; app screens use
          demonstration data.
        </p>
      </footer>
    </Section>
  );
}
