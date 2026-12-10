import * as quickaid from './quickaid';
import * as rowszeinsDelight from './rowszeins-delight';
import * as sentinelFs from './sentinel-fs';
import * as siamealSnap from './siameal-snap';
import * as thisSite from './this-site';
import * as threadAndForm from './thread-and-form';

/** Each case study's share image and its description, by project slug. */
export const socialImages: Record<string, { alt: string; renderImage: () => Response | Promise<Response> }> = {
  quickaid,
  'rowszeins-delight': rowszeinsDelight,
  'sentinel-fs': sentinelFs,
  'siameal-snap': siamealSnap,
  'this-site': thisSite,
  'thread-and-form': threadAndForm,
};
