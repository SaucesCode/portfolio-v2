import { AskButton } from '@/components/case/AskButton';
import { QuestionTrace } from '@/components/case/QuestionTrace';
import { getCaseStudy } from '@/data/projects';
import type { CaseContent, CaseMeta } from './types';

const project = getCaseStudy('this-site');
const shot = (name: string) => ({ src: `/work/this-site/${name}.jpg`, width: 2880, height: 1800 });

export const meta: CaseMeta = {
  copy: {
    title: 'This site: a portfolio that shows its work, with an AI assistant',
    description:
      'Case study: a Next.js portfolio that opens on an index of every project, with software to try in its case studies, an AI assistant that answers only from the site, and a project form that works without a mail app.',
  },
  entity: { '@type': 'WebSite', url: project.links[0].href },
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Web and AI',
  lede: 'A portfolio that shows its work: every project on the first screen, software you can use in the case studies, and an assistant that answers only from what is here.',
  facts: [
    { term: 'What it is', detail: project.provenance },
    { term: 'My part', detail: 'Design, copy, code and tests' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Where it stands', detail: 'Live on saucescode.xyz, updated December 2026' },
  ],
  proof: [
    { figure: '300+', label: 'end-to-end tests against the built site, in a desktop and a phone browser, before every release' },
    { figure: '3.5 s', label: 'the longest the assistant waits on one model before a second one is asked; the first answer wins' },
    { figure: '2', label: 'languages it answers in, English and Tagalog, and only from what is on this site' },
  ],
  hero: {
    shot: shot('demo'),
    alt: 'The homepage’s first screen: every project’s name in large capitals with SentinelFS filled in and the page in its near-black, a tilted slab showing the app sorting a folder, and the Systems, All and Websites dial below the list.',
  },
  chapters: [
    {
      id: 'problem',
      notes: (
        <>
          <p>A portfolio usually tells a client what someone can build. James wanted this one to show it. In his words:</p>
          <blockquote>
            <p>
              “This is what I can build, especially with AI. I want to show people what I can build and what else I can do, and
              show it already with this portfolio.”
            </p>
          </blockquote>
          <p>
            So the first screen is the work itself, the case studies hold software you can use, the assistant answers questions
            about the work without inventing prices or clients, and getting in touch works on a laptop with no mail app set up.
          </p>
        </>
      ),
      title: 'Show it, don’t list it',
      body: (
        <>
          <p>
            A portfolio usually tells a client what someone can build. James wanted this one to show it: the first screen is
            the work itself, the case studies open in place and hold software you can use, and the assistant answers questions
            about the work without inventing prices or clients.
          </p>
          <p>Each is a small system of its own, and each is something a client might want on their own site.</p>
        </>
      ),
    },
    {
      id: 'index',
      notes: (
        <ul>
          <li>
            Browse every project from the first screen. Point at a name, or scroll to it on a phone, and the page takes on that
            project’s colours while a 3D slab turns to show its screen. A dial narrows the list to systems or websites.
          </li>
          <li>
            Try the software in its case study. Record a sale in a miniature of the Rowszein’s Delight owner panel, or restyle the
            Thread & Form storefront. Both run in the browser with sample data. On a phone, the dashboard opens full screen in the
            app’s own phone layout.
          </li>
          <li>
            Take the guided tour: eight screens of the real owner panel, one at a time, captured from the app running with
            demonstration data.
          </li>
        </ul>
      ),
      title: 'Every project from the first screen',
      face: {
        shot: shot('index-panel'),
        alt: 'The homepage index in Kinetix Athletics’ volt yellow, opened in place: its screen enlarged on the left and, on the right, its type, where it comes from, year, summary and links, with Return and Next buttons.',
      },
      body: (
        <p>
          The homepage is the list of work. Point at a name, or scroll to it on a phone, and the page takes on that project’s
          colours while a 3D slab turns to show its screen. A dial narrows the list to systems or websites, and a case study
          opens beside the slab, its chapters moving across as you scroll.
        </p>
      ),
    },
    {
      id: 'assistant',
      title: 'Ask about the work',
      face: {
        shot: shot('assistant'),
        alt: 'The “Ask about my work” panel open at the right edge of the homepage, with three suggested questions, a box for your own and a note that answers come from this site’s content only.',
      },
      body: (
        <>
          <p>
            Ask in plain words, in English or Tagalog. The answer comes only from what is on the site, with buttons that take
            you to the right section or project. A question passes through five parts before its answer appears, and the server
            can say no at three of them; Try it follows one through.
          </p>
          <AskButton />
        </>
      ),
    },
    {
      id: 'form',
      title: 'Start a project without a mail app',
      face: {
        shot: shot('form'),
        alt: 'The “Start a project” form open at the right edge of the homepage, filled in with a fictional bakery owner’s request: a business system, needed in 1–3 months. Nothing was sent.',
        badge: 'Fictional request; nothing was sent',
      },
      body: (
        <p>
          A short form that emails James with the visitor as the reply address. A half-written message survives closing the
          form or reloading the page, and if sending fails, the text stays and the address is one tap from being copied.
        </p>
      ),
    },
    {
      id: 'put-together',
      notes: (
        <>
          <ul>
            <li>Browser: static pages. The live demos run here, on sample data, and send nothing anywhere.</li>
            <li>Vercel: serves the pages from its edge network and runs the two server routes.</li>
            <li>
              Server routes: one for questions and one for project messages. Each checks where a request came from, what it contains
              and whether it is within its limits.
            </li>
            <li>Upstash Redis: keeps the counters behind those limits. Checking and counting take one round trip per request.</li>
            <li>
              Gemini: writes the assistant’s answers from the site’s content. A second model steps in when the first is overloaded,
              returns no answer or is still silent after 3.5 seconds; the first answer wins.
            </li>
            <li>Resend: delivers project messages to James’s inbox, with the visitor as the reply address.</li>
          </ul>
          <h3>Pages that are already built</h3>
          <p>
            Every page is built ahead of time and served as a file, so it loads fast. Apart from resizing images, only the two
            server routes run code, and only when someone uses them.
          </p>
          <h3>Readable by people, search engines and AI</h3>
          <p>
            Each page describes itself in structured data, and a plain-text map of the site at /llms.txt is written for language
            models. The assistant reads that same summary, so it knows only what the site says.
          </p>
        </>
      ),
      title: 'How it is put together',
      body: (
        <>
          <p>
            Every page is built ahead of time and served by Vercel as a file. Only two server routes run code, one for
            questions and one for project messages; each checks where a request came from, what it contains and whether it is
            within limits kept in Upstash Redis.
          </p>
          <p>
            Gemini writes the answers; a second model steps in when the first is overloaded, returns nothing or is silent
            after 3.5 seconds. Resend delivers project messages. A plain-text map at{' '}
            <a href="/llms.txt">/llms.txt</a> is written for language models, and the assistant reads the same summary.
          </p>
        </>
      ),
    },
    {
      id: 'tested',
      notes: (
        <>
          <ul>
            <li>
              More than 300 automated end-to-end tests run against the built site, in a desktop browser and a phone browser, before
              every release.
            </li>
            <li>
              During tests, small local stand-ins replace Gemini and Resend, so every failure (an overloaded model, an answer that is
              not valid, an email that is refused) is tested without calling either service.
            </li>
            <li>
              Every feature is read by a fresh reviewer before it ships, and the assistant is checked with real questions against
              the real model before each release. Real answers arrive in about two seconds.
            </li>
          </ul>
          <h3>What it does not do yet</h3>
          <ul>
            <li>Answers arrive whole, not word by word.</li>
            <li>
              The assistant runs on a free tier with a daily allowance. On a very busy day it says so and offers James’s email
              instead.
            </li>
            <li>It knows only what is on this site, and declines questions about anything else.</li>
            <li>
              The project form needs its email service to be set up. When it is not, sending opens the visitor’s own email app with
              the message filled in.
            </li>
            <li>Questions asked to the assistant are not kept, so there is no history of past questions to learn from.</li>
          </ul>
        </>
      ),
      title: 'How it is tested, and what it does not do',
      body: (
        <ul>
          <li>
            More than 300 end-to-end tests run against the built site, in a desktop and a phone browser, with local stand-ins
            for Gemini and Resend so every failure is tested without calling either.
          </li>
          <li>Answers arrive whole, not word by word, and the assistant declines questions about anything but this site.</li>
          <li>It runs on a free tier with a daily allowance; on a very busy day it says so and offers James’s email instead.</li>
          <li>Questions are not kept, so there is no history of past questions to learn from.</li>
        </ul>
      ),
    },
  ],
  tryIt: [
    {
      id: 'question-trace',
      label: 'One question, followed',
      title: 'Following one question through the assistant',
      node: (
        <div className="bg-ink p-6 text-wall sm:p-10 [&_:focus-visible]:outline-wall">
          <QuestionTrace />
        </div>
      ),
    },
  ],
};
