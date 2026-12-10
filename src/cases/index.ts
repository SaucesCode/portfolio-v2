import * as quickaid from './quickaid';
import * as rowszeinsDelight from './rowszeins-delight';
import * as sentinelFs from './sentinel-fs';
import * as siamealSnap from './siameal-snap';
import * as thisSite from './this-site';
import * as threadAndForm from './thread-and-form';
import type { CaseContent, CaseMeta } from './types';

const studies = [sentinelFs, rowszeinsDelight, siamealSnap, threadAndForm, quickaid, thisSite];

/** Every case study's chapters, by project slug, for the homepage's index to open in place. */
export const caseContents: Record<string, CaseContent> = Object.fromEntries(studies.map((study) => [study.content.slug, study.content]));

/** What each case study's own address tells search engines and link previews. */
export const caseMeta: Record<string, CaseMeta> = Object.fromEntries(studies.map((study) => [study.content.slug, study.meta]));
