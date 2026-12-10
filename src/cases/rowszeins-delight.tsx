import { ApplicationWalkthrough } from '@/components/ApplicationWalkthrough';
import { SaleTrace } from '@/components/case/SaleTrace';
import { RowszeinLiveDemo } from '@/components/live/RowszeinLiveDemo';
import { getCaseStudy, rowszeinScreen } from '@/data/projects';
import type { CaseContent, CaseMeta, ChapterFace } from './types';

const project = getCaseStudy('rowszeins-delight');
const tour = project.walkthrough ?? [];
const [dashboard, orders, recordSale, inventory, recipes, analytics, boxes, settings] = tour;

type Screen = { title: string; body: string; detail: string };

/** The owner's routine beyond the dashboard, with what the code does behind each screen. */
const ownerScreens: Screen[] = [
  orders,
  recordSale,
  {
    title: 'Review every sale',
    body: 'Sales are grouped by day with their items and totals, and can be searched and filtered by date.',
    detail:
      'The totals under the list come from the posted ledger entries. Gross sales, adjustments and cancellations are reported separately, so an edited sale never silently rewrites an earlier day.',
  },
  inventory,
  recipes,
  analytics,
  boxes,
  {
    title: 'Pay partners what they are owed',
    body: 'Each partner’s items, how many sold, and what the shop still owes them for any period, ready to download.',
    detail: 'Payouts are recorded against the partner and can be voided with a reason, so the amount still owed is always computed, never typed in.',
  },
  {
    title: 'Track where the money goes',
    body: 'Expenses by category and day, with search, date filters and export.',
    detail: 'Expenses export as CSV or PDF, and together with sales they feed the profit figures on the dashboard.',
  },
  settings,
].filter((screen): screen is Screen => Boolean(screen?.detail));

const capabilities: [string, boolean][] = [
  ['See products and stock levels', true],
  ['Record a sale', true],
  ['See past sales', true],
  ['Edit or cancel a sale', false],
  ['Export sales', false],
  ['See and change recipes and their costs', false],
  ['Change products and ingredients', false],
  ['Adjust stock by hand', false],
  ['Record expenses', false],
  ['See profit and finance reports', false],
];

const demo = 'Demonstration data';
const screen = (name: string, alt: string): ChapterFace => ({ shot: rowszeinScreen(name), alt, badge: demo });

export const meta: CaseMeta = {
  copy: {
    title: 'Rowszein’s Delight: a business system for a dessert shop',
    description:
      'Case study: a Django REST and React system for a dessert shop, with online orders, recipes linked to stock so every sale takes the right ingredients out of the pantry, and profit after partners and expenses.',
  },
  entity: { '@type': 'SoftwareApplication', applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser' },
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Software',
  lede: 'A business system for a dessert shop, where every sale takes the right amount of each ingredient out of stock and every product knows what it costs to make.',
  facts: [
    { term: 'What it is', detail: project.provenance },
    { term: 'My part', detail: 'Product design, front end, API and database' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Where it stands', detail: 'In development: pre-launch hardening done, not yet declared production-ready' },
  ],
  proof: [
    { figure: '351', label: 'backend tests, every one passing when re-run on 16 November 2026' },
    { figure: '1 sale', label: 'works back through its recipe and takes exactly what was used out of stock' },
    { figure: '4 checks', label: 'on every push: the backend on SQLite and PostgreSQL, type check, lint and build, and a dependency audit' },
  ],
  hero: {
    shot: dashboard.shot,
    alt: 'The Rowszein’s Delight business overview for the year: net sales, total expenses, net profit and low-stock count, a monthly trend chart, the top five products, and a warning that one ingredient is running low.',
    badge: demo,
  },
  chapters: [
    {
      id: 'problem',
      title: 'Flour by the kilo, cake by the slice',
      body: (
        <>
          <p>
            A dessert shop buys its ingredients by weight and sells its products by the piece. Between the two sits a recipe,
            and that is where the numbers usually get lost: how much stock is left, what one slice really costs, and which
            products earn their place.
          </p>
          <p>
            Here a product has a recipe, a recipe lists its ingredients for one batch and how many pieces it yields, and a
            recorded sale works back through the recipe to take exactly what was used out of stock. Costs and margins come
            from the same numbers, so they cannot drift apart.
          </p>
        </>
      ),
    },
    {
      id: 'owner',
      notes: (
        <>
          <p>
            Beyond the dashboard, ten screens cover the routine: orders and selling, stock and costing, money, and the shop itself.
            The second line under each says what the code does behind it.
          </p>
          <ul>
            {ownerScreens.map((screen) => (
              <li key={screen.title}>
                <strong>{screen.title}.</strong> {screen.body}
                <br />
                {screen.detail}
              </li>
            ))}
          </ul>
        </>
      ),
      title: 'What the owner works with',
      face: { shot: orders.shot, alt: `${project.title}: ${orders.title.toLowerCase()}. ${orders.body}`, badge: demo },
      body: (
        <ul>
          <li>Orders and selling: online orders to confirm, sales recorded at the counter, every sale searchable by day.</li>
          <li>Stock and costing: ingredients with low-stock warnings, recipes that price each product, ready-made boxes.</li>
          <li>
            Money: expenses by category, and what the shop owes each partner, computed from payouts that can be voided with a
            reason, never typed in.
          </li>
          <li>Totals come from posted ledger entries, so an edited sale never silently rewrites an earlier day.</li>
        </ul>
      ),
    },
    {
      id: 'customers',
      notes: (
        <ul>
          <li>The shop: customers fill a box from today’s donuts or pick a ready-made one; no account is needed.</li>
          <li>After ordering, customers get their own status page that shows whether the shop has confirmed.</li>
          <li>The same shop works on a phone at 390 pixels wide, with the demonstration-data notice shown.</li>
        </ul>
      ),
      title: 'What customers see',
      face: screen('shop', 'The Rowszein’s Delight shop: build a box of 6 or 12 from today’s donuts'),
      body: (
        <p>
          The same system runs the public shop. Customers fill a box from today’s donuts or pick a ready-made one, with no
          account needed, and get their own status page that shows whether the shop has confirmed. An order placed on a phone
          lands in the owner’s Orders screen.
        </p>
      ),
    },
    {
      id: 'one-sale',
      title: 'Following one sale through',
      face: { shot: recordSale.shot, alt: `${project.title}: ${recordSale.title.toLowerCase()}. ${recordSale.body}`, badge: demo },
      body: (
        <p>
          Recording a sale is the one action that touches stock, money and history at the same time. A dropped connection, a
          double tap or two tills selling the last slice must not leave those three disagreeing. The server locks the rows it
          changes and refuses a sale that would overdraw stock; Try it traces each step.
        </p>
      ),
    },
    {
      id: 'put-together',
      notes: (
        <>
          <ul>
            <li>Browser: a React 19 single-page app built with Vite. TanStack Query caches server data; forms are validated with Zod.</li>
            <li>
              Vercel: serves the app and the public shop, and forwards every /api request to the backend, so the browser only ever
              talks to one origin.
            </li>
            <li>
              Render: Django REST Framework, split into apps for accounts, ingredients, products, recipes, sales, expenses and the
              dashboard.
            </li>
            <li>PostgreSQL: the source of truth. Row locks and constraints do the work that must never be left to the browser.</li>
          </ul>
          <h3>Signing in</h3>
          <p>
            Sessions are JSON Web Tokens kept in httpOnly cookies, so scripts on the page cannot read them, and every
            cookie-authenticated request that changes data must carry a CSRF token. Each signed-in device has its own server-side
            session record, and sign-in attempts are rate-limited. The public shop reads the product catalogue without signing in.
          </p>
          <h3>Who can do what</h3>
          <p>
            Two roles, checked on the server for every request. Each API view declares the permission each action needs, and a view
            that declares nothing refuses everyone.
          </p>
          <table>
            <caption className="sr-only">Permissions by role</caption>
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Staff</th>
                <th scope="col">Owner</th>
              </tr>
            </thead>
            <tbody>
              {capabilities.map(([label, staff]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{staff ? 'Yes' : 'No'}</td>
                  <td>Yes</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ),
      title: 'How it is put together',
      body: (
        <>
          <p>
            A React 19 app on Vercel forwards every /api request to Django REST Framework on Render, over PostgreSQL, so the
            browser only ever talks to one origin. Row locks and constraints do the work that must never be left to the
            browser.
          </p>
          <p>
            Sessions are JSON Web Tokens in httpOnly cookies, with a CSRF token on every change and rate-limited sign-in. Two
            roles are checked on the server for every request: staff can sell and see stock and sales; only the owner can edit
            sales, recipes, stock, expenses and finance. A view that declares no permission refuses everyone.
          </p>
        </>
      ),
    },
    {
      id: 'tested',
      notes: (
        <>
          <p>
            The backend has 351 automated tests across every part of the app: sales and stock, online orders, shop settings,
            accounts, products, recipes, expenses and the dashboard. The sales tests cover the failures that matter most for a shop:
            a sale that would overdraw stock, a retry after a dropped connection, an edit made from a stale screen, two tills selling
            the last item at once, and a sale cancelled twice.
          </p>
          <p>
            I re-ran the suite on 16 November 2026: every test passed, with 17 PostgreSQL-only tests skipped on SQLite. Every push
            also runs four automatic checks: the backend on SQLite and on a throwaway PostgreSQL, the frontend’s type check, lint and
            build, and a dependency audit.
          </p>
          <h3>What is not done yet</h3>
          <ul>
            <li>
              The project’s README still lists it as in development: production, infrastructure and deployment validation are open
              gates, so it is not presented as production-ready.
            </li>
            <li>
              Pre-launch hardening is merged (HTTPS with HSTS, a Content-Security-Policy, and four automatic checks on every push),
              but the box screens have not yet been tested end to end with a signed-in owner.
            </li>
            <li>This case study shows the owner panel at desktop width only.</li>
            <li>
              The screenshots come from the version published on 16 November 2026, running locally with fictional demonstration
              data.
            </li>
          </ul>
        </>
      ),
      title: 'How it is tested, and what is not done',
      body: (
        <ul>
          <li>
            351 backend tests, re-run on 16 November 2026: every one passed, with 17 PostgreSQL-only tests skipped on SQLite.
            They include overdrawn stock, retries, stale edits, two tills selling the last item and a sale cancelled twice.
          </li>
          <li>
            The README still lists it as in development: production, infrastructure and deployment validation are open, so it
            is not presented as production-ready.
          </li>
          <li>The box screens have not yet been tested end to end with a signed-in owner.</li>
          <li>Screens come from the version published on 16 November 2026, run locally with fictional data.</li>
        </ul>
      ),
    },
  ],
  tryIt: [
    {
      id: 'record-a-sale',
      label: 'Record a sale',
      title: 'Try it: record a sale',
      node: (
        // The open stack rises past the copy above the window (about 100px on phones, 140px on small
        // tablets, 70px beside it on laptops); the panel's scroll area would clip it, so the room it
        // rises into is kept at the top.
        <div className="pt-28 sm:pt-40 lg:pt-20">
          <RowszeinLiveDemo>
            <p className="max-w-[44ch] text-lg leading-relaxed">
              Record a sale and the figures, the stock and the newest sale change on the dashboard. Then open it up to see the
              design, the logic and the tables underneath. It runs in your browser on sample data, and nothing is saved.
            </p>
          </RowszeinLiveDemo>
        </div>
      ),
    },
    {
      id: 'tour',
      label: 'The guided tour',
      title: 'The owner’s screens, one at a time',
      node: <ApplicationWalkthrough title={project.title} steps={tour} />,
    },
    {
      id: 'sale-trace',
      label: 'One sale, traced',
      title: 'Following one sale through the system',
      node: (
        <div className="bg-ink p-6 text-wall sm:p-10 [&_:focus-visible]:outline-wall">
          <SaleTrace />
        </div>
      ),
    },
  ],
};
