export interface Service {
  id: string;
  name: string;
  description: string;
  /** Slugs of projects that show this kind of work, the lead first. */
  examples: [string, string];
  /** The project whose colours and screen the homepage shows while this service is the active line. */
  lead: string;
  /** The stretch of the stack this service covers, as indexes into `stackStops`. */
  span: [number, number];
}

/** The layers of a product, from what is stored to what is seen. */
export const stackStops = ['Data', 'Logic', 'Interface', 'Design'] as const;

export const services: Service[] = [
  {
    id: 'applications',
    name: 'Web applications and business systems',
    description:
      'Tools built around how your team actually works: records, approvals, inventory, dashboards and reports, with roles and logins where they matter.',
    examples: ['rowszeins-delight', 'quickaid'],
    lead: 'rowszeins-delight',
    span: [0, 2],
  },
  {
    id: 'backend',
    name: 'APIs, databases and integrations',
    description:
      'REST APIs, PostgreSQL data models, authentication and exports, so the numbers on screen come from one reliable source.',
    examples: ['portfolio-cms', 'rowszeins-delight'],
    lead: 'portfolio-cms',
    span: [0, 1],
  },
  {
    id: 'wordpress',
    name: 'WordPress sites and custom themes',
    description:
      'Block themes your team edits in the WordPress Site Editor, with no page builder and no pile of plugins to keep updated.',
    examples: ['kinetix-athletics', 'thread-and-form'],
    lead: 'kinetix-athletics',
    span: [1, 3],
  },
  {
    id: 'websites',
    name: 'Websites, stores and landing pages',
    description:
      'Marketing sites, product pages and campaign pages designed and built by the same person, so what launches is what you approved.',
    examples: ['valence-capital', 'nexus-ai'],
    lead: 'valence-capital',
    span: [2, 3],
  },
];
