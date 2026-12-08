import { site } from '@/data/site';

export type Level = 0 | 1 | 2 | 3 | 4;

export interface Contributions {
  total: number;
  /** Every day GitHub shows on the profile's calendar, oldest first. */
  days: { date: string; level: Level }[];
}

const dayCell = /<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bdata-level="([0-4])"/g;
const totalHeading = /id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\s+in the last year/;

/**
 * Reads the calendar from the profile's public contributions page: the same page, and so the same
 * count, that a signed-out visitor sees. Private contributions appear only if the owner chose to
 * show them on the profile.
 */
export function parseContributions(html: string): Contributions {
  const days = [...html.matchAll(dayCell)].map(([, date, level]) => ({ date, level: Number(level) as Level }));
  const total = html.match(totalHeading)?.[1];
  if (days.length === 0 || total === undefined) throw new Error('Unrecognised contributions page');
  days.sort((a, b) => a.date.localeCompare(b.date));
  return { total: Number(total.replace(/,/g, '')), days };
}

/**
 * The last year of contributions, cached for a day. When a daily refresh fails, Next keeps serving
 * the last good response (a cached fetch is only replaced by a 200), so the graph never empties.
 */
export async function getContributions(): Promise<Contributions> {
  const base = process.env.GITHUB_BASE_URL ?? 'https://github.com';
  const response = await fetch(`${base}/users/${site.githubHandle}/contributions`, {
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub contributions: ${response.status}`);
  return parseContributions(await response.text());
}
