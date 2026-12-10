export interface Term {
  id: 'approach' | 'timeline' | 'timezones' | 'after-launch' | 'payment';
  title: string;
  /** How a visitor would ask it, for answer engines (the homepage's FAQ structured data). */
  question: string;
  body: string;
}

/**
 * How working together goes, in the owner's approved words. Prices are discussed per project and never
 * published: the approach is described, no amount ever is. Read by the homepage, llms.txt and, later,
 * the site assistant.
 */
export const terms: Term[] = [
  {
    id: 'approach',
    title: 'How a project starts',
    question: 'How does a project with James start?',
    body: 'Every project starts with a short call about what you need. You then get a fixed price, agreed before any work starts. Based in the Philippines? Ask for a local quote.',
  },
  {
    id: 'timeline',
    title: 'How long it takes',
    question: 'How long does a website or business system take to build?',
    body: 'A landing page usually takes 1–2 weeks, a WordPress site 3–5 weeks, and a business system 6–12 weeks, depending on scope.',
  },
  {
    id: 'timezones',
    title: 'Working across time zones',
    question: 'Can James work with clients outside the Philippines?',
    body: 'I’m in the Philippines (UTC+8) and work with clients anywhere. You get at least 3–4 hours of overlap every working day for calls, written progress updates twice a week, and a reply within one business day.',
  },
  {
    id: 'after-launch',
    title: 'After launch',
    question: 'What happens after the project launches?',
    body: 'Anything that breaks in the first 30 days is fixed free. After that, you can keep me on a monthly care plan for updates and small changes, or ask for work only when you need it. Either way, the code lives on your own GitHub, with a short guide to running it.',
  },
  {
    id: 'payment',
    title: 'Payment',
    question: 'How does payment work?',
    body: '50% to start and 50% at launch. Business systems are split into three milestones.',
  },
];

export interface Phase {
  title: string;
  note: string;
  /** The payment that falls due at this point, when one does. */
  pay?: string;
}

/**
 * The same terms as a sequence a client can take in at a glance. Every phrase comes from the terms
 * above; nothing here is new.
 */
export const phases: Phase[] = [
  { title: 'Short call', note: 'About what you need' },
  { title: 'Fixed price', note: 'Agreed before any work starts', pay: '50% to start' },
  { title: 'Build', note: 'Written updates twice a week' },
  { title: 'Launch', note: 'The code lives on your own GitHub', pay: '50% at launch' },
  { title: '30 days of fixes', note: 'Free, then an optional care plan' },
];
