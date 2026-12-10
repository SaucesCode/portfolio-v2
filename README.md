# saucescode.xyz

The portfolio of **James Patrick De Mesa**, a full-stack software engineer in Lucena City, Philippines, who builds web applications, business systems, automations, WordPress themes and websites.

**Live site: [saucescode.xyz](https://www.saucescode.xyz)**

The site's job is to show working software instead of describing it. It opens on an index of every project; a case study opens in place, chapter by chapter, with the software itself to try.

## What's on it

- **The index.** Every project in one list beside a 3D slab that shows the one under the pointer. Filter by software or websites. A project with a case study opens it in place, at its own address (`/work/<slug>`); reading down turns its chapters sideways, and the arrows, arrow keys or a sideways swipe do the same.
- **Six case studies**, each with "Read the full notes" behind every chapter:
  - [SentinelFS](https://www.saucescode.xyz/work/sentinel-fs): an Electron and React app that sorts Windows downloads by the site they came from and can undo every move.
  - [Rowszein's Delight](https://www.saucescode.xyz/work/rowszeins-delight): a Django REST and React system for a dessert shop, where every sale takes its recipe's ingredients out of stock. Try recording a sale in a live demo, then open it up into its design, logic and data layers.
  - [SiaMeal Snap](https://www.saucescode.xyz/work/siameal-snap): a React Native calorie tracker that estimates a meal from a photo or a sentence.
  - [Thread & Form](https://www.saucescode.xyz/work/thread-and-form): a WordPress block theme. Restyle it live from its own `theme.json` tokens, or scroll its pages at full length.
  - [QuickAid](https://www.saucescode.xyz/work/quickaid): his BSIT capstone, an application system for crisis assistance, with a map showing how each application is placed in its barangay rather than at a home address.
  - [This site](https://www.saucescode.xyz/work/this-site): how the site and its assistant are built.
- **Ask about my work.** An assistant that answers only from the site: every case study in full, James's background and his working terms. It knows which study and chapter you are reading, never states a price, and hands over to the project form when you want to start something.
- **Start a project.** A form that sends without a mail app, keeps your text if sending fails, and offers email instead.
- Services, how a project runs (five steps, with when payments fall), About and Contact.

### How the proof is kept honest

Every screenshot comes from the real project. Where a screen needs a login, the app was run locally with clearly labelled demonstration data. Each project says where it comes from (a personal project, a concept build for a fictional brand, or his capstone), and none is presented as client work. The tests check these rules.

## Stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS 4 plus CSS Modules for component styles and motion; anime.js for the slab
- Gemini (free tier) for the assistant, with a fallback model; Upstash Redis for rate limits and an off switch
- Resend for the project form
- Playwright for end-to-end tests on desktop and phone
- Deployed on Vercel

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (webpack) |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm run test:e2e` | Playwright suite (starts the dev server if none is running) |

The site runs without any environment variables: the assistant and the project form then say they are off and offer email instead. To switch them on, copy `.env.example` to `.env.local` and fill in the Gemini key, the Upstash Redis store and the Resend key it describes.

## Project structure

```
src/
  app/                  Routes, metadata, sitemap, robots, llms.txt, llms-full.txt, social images
    api/ask/            The assistant: validation, limits, prompt, model call
    api/inquiry/        The project form
    work/[slug]/        Each case study's own address, opening the homepage with it open
  cases/                Each case study's chapters, figures and Try it pieces
  components/
    index/              The project index, slab, case track and Try it panel
    home/               Services, process, About and Contact
    ask/, inquiry/      The assistant panel and project form
    live/, stack/       Live demos and the layer stack
  data/
    projects.ts         Every project: copy, links, screenshots, provenance
    profile.ts          James's background, as he approved it
    services.ts, terms.ts, site.ts
  lib/                  SEO, site knowledge for the assistant, case-study text
public/work/<slug>/     Screenshots and full-length captures
tests/                  Playwright specs and stand-ins for Gemini, Resend and GitHub
```

`src/data/projects.ts` and `src/cases/` are the single source for project content. The index, the case studies, the sitemap, the structured data, `llms.txt` and the assistant all read from them, so they never drift apart.

### Adding a case study

1. Add `caseStudy: '/work/<slug>'` and `caseStudyDates: { published, updated }` to the project in `projects.ts`.
2. Write its content in `src/cases/<slug>.tsx` and add it to `src/cases/index.ts`.

When you change a case study, update its `updated` date: the sitemap and structured data use it.

## Search and AI engines

Generated at build time from the data above:

- Canonical URLs, Open Graph and Twitter tags, descriptions within 160 characters, and a social image for every page
- `sitemap.xml` with last-updated dates, and `robots.txt`
- JSON-LD: `Person` (with place, languages, schools, credentials, award and services offered), `ProfilePage`, `WebSite`, an `ItemList` of all work, an `FAQPage` of the working terms, and for each case study an `Article`, the work it describes, its source code and a breadcrumb
- IndexNow: after a deploy that changes what pages say, `npm run indexnow` tells Bing and the other IndexNow engines to crawl every page in the sitemap again (the key is the 32-character `.txt` file in `public/`)
- [`/llms.txt`](https://www.saucescode.xyz/llms.txt), a plain-text map of the site for language models, and [`/llms-full.txt`](https://www.saucescode.xyz/llms-full.txt) with every case study in full

## Testing

```bash
npm run build
npx next start -p 3001
PLAYWRIGHT_BASE_URL=http://localhost:3001 npx playwright test --workers=1
```

The suite covers metadata and structured data, alt text and heading order, keyboard use, reading a case study sideways, the live demos, the assistant's limits and fallbacks (against a local stand-in, never the real model), the project form, reduced motion, layouts from phones to wide screens, and that no prices, placeholder quotes or client claims appear.

## Deployment

Pushes to `main` deploy to production on Vercel at `www.saucescode.xyz`. Other branches get preview URLs, which still use the production domain in their canonical tags, so search engines only ever index one address.

## Contact

- Site: [saucescode.xyz](https://www.saucescode.xyz)
- Email: [jamesspatrickdm@gmail.com](mailto:jamesspatrickdm@gmail.com)
- LinkedIn: [James Patrick De Mesa](https://www.linkedin.com/in/james-patrick-de-mesa-93582424b/)
- GitHub: [@SaucesCode](https://github.com/SaucesCode)
