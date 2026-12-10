import { getCaseStudy } from '@/data/projects';
import type { CaseContent, CaseMeta } from './types';

const project = getCaseStudy('siameal-snap');
const phone = (name: string) => ({ src: `/work/siameal-snap/${name}.jpg`, width: 780, height: 1688 });

export const meta: CaseMeta = {
  copy: {
    title: 'SiaMeal Snap: a calorie tracker that checks with you first',
    description:
      'Case study of an app in development: a React Native and Supabase calorie tracker that estimates a meal from a photo or a sentence, and saves nothing until you have checked it.',
  },
  entity: { '@type': 'SoftwareApplication', applicationCategory: 'HealthApplication', operatingSystem: 'Android, iOS' },
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Mobile app',
  lede: 'A calorie tracker for phones: snap a meal or describe it, and check the estimate before anything is saved.',
  facts: [
    { term: 'What it is', detail: project.provenance },
    { term: 'My part', detail: 'Design and nearly all of the code, app and backend' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Where it stands', detail: 'In development and not released; last updated 1 December 2026' },
  ],
  proof: [
    { figure: '512 px', label: 'the widest a meal photo travels: it is shrunk on the phone before it is sent' },
    { figure: '0', label: 'AI keys inside the app: they are secrets of the server function that calls the models' },
    { figure: 'Nothing', label: 'is saved until you check it: a photo or a sentence becomes a draft you review first' },
  ],
  hero: {
    shot: project.poster,
    alt: 'Three SiaMeal Snap screens: Today, with 560 of 2,000 kcal eaten and macro bars; History, with a week of daily rings; and Water, at 1.3 of 2.5 litres.',
    badge: 'Sample meals, from the app’s web build at phone size',
  },
  chapters: [
    {
      id: 'photo-to-number',
      notes: (
        <>
          <p>
            A phone photo is several megabytes; the estimate needs a fraction of that. The app shrinks the picture to 512 pixels
            wide on the phone, then sends it to a Supabase edge function. The function asks Google’s Gemini models in turn and, if
            none answers, OpenAI’s, and returns the meal, its portions, calories, macros and ingredients.
          </p>
          <p>
            The model keys exist only as secrets of that function, never in the app. If the picture is not food, the app says what
            it sees instead and offers to try again or type the meal.
          </p>
          <p>
            Typing works the same way: describe a meal in plain words, with amounts if you know them, or tap an example such as
            chicken adobo and rice.
          </p>
        </>
      ),
      title: 'From a photo to a number',
      face: {
        shot: phone('text'),
        alt: 'The “Type what you ate” sheet: a box with the hint “e.g. 2 pieces chicken adobo with 1 cup of rice”, example chips such as Chicken adobo & rice and Pandesal & eggs, and a Count it button.',
        fit: 'contain',
      },
      body: (
        <>
          <p>
            A phone photo is several megabytes; the estimate needs a fraction of that. The app shrinks it to 512 pixels wide on
            the phone and sends it to a Supabase edge function, which asks Google’s Gemini models in turn and, if none answers,
            OpenAI’s. A meal can also be typed in plain words.
          </p>
          <p>
            The model keys exist only as secrets of that function, never in the app. If the picture is not food, the app says
            what it sees instead.
          </p>
        </>
      ),
    },
    {
      id: 'checking',
      title: 'Checking before saving',
      face: {
        shot: phone('meal'),
        alt: 'A logged lunch, chicken adobo with rice: 680 kcal, 42 g protein, 72 g carbs and 22 g fat, its ingredients, and buttons to log it again, ask Sia, edit or delete it.',
        fit: 'contain',
      },
      body: (
        <p>
          An estimate is a guess, so it is never written straight to the log. A photo or a sentence becomes a draft on a review
          screen, where portions and ingredients can be changed first. Only then is it saved, to a PostgreSQL database whose
          rows each user can read and change only for themselves.
        </p>
      ),
    },
    {
      id: 'the-day',
      notes: (
        <ul>
          <li>A logged meal shows its calories, macros and ingredients, and can be logged again, edited or asked about.</li>
          <li>Water has a dial for the day, one-tap amounts and a list that can be undone entry by entry.</li>
          <li>The week has its own rings, and Sia, the app’s cat, reacts to what is logged.</li>
        </ul>
      ),
      title: 'The rest of the day',
      face: {
        shot: phone('water'),
        alt: 'The Water screen: 1.3 L of a 2.5 L goal on a dial, buttons for 250 ml, 500 ml, 750 ml and 1 L, and today’s two entries with times.',
        fit: 'contain',
      },
      body: (
        <>
          <p>
            Daily targets come from the Mifflin–St Jeor formula, using the body, activity and goal set in the app, and are
            worked out again when a new weight is logged. Water has its own dial, the week its own rings, and Sia, the app’s
            cat, reacts to what is logged.
          </p>
          <p>The coach answers nutrition questions knowing what is left for the day, and stays on that subject.</p>
        </>
      ),
    },
    {
      id: 'where-it-stands',
      title: 'Where it stands',
      body: (
        <ul>
          <li>It is not released. There is no store listing yet, and the screens here come from its web build with sample meals.</li>
          <li>Calorie and macro figures are estimates from an AI model and can be wrong, which is why every one is shown for checking first.</li>
          <li>The coach shares general nutrition information, not medical advice, and says so under every conversation.</li>
        </ul>
      ),
    },
  ],
};
