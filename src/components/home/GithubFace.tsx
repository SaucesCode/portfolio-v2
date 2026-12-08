import { site } from '@/data/site';
import type { Contributions } from '@/lib/github/contributions';
import styles from './GithubFace.module.css';

/** GitHub's own dark-theme greens, from no contributions (0) to the most (4). */
const levelColours = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'] as const;

const cell = 10;
const step = 13;

/** The calendar as GitHub lays it out: a column per week, Sunday at the top. */
function Calendar({ days }: { days: Contributions['days'] }) {
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((days.length + offset) / 7);
  return (
    <svg className={styles.grid} viewBox={`0 0 ${weeks * step - (step - cell)} ${7 * step - (step - cell)}`} aria-hidden>
      {days.map((day, i) => (
        <rect
          key={day.date}
          x={Math.floor((i + offset) / 7) * step}
          y={((i + offset) % 7) * step}
          width={cell}
          height={cell}
          rx={2}
          fill={levelColours[day.level]}
        />
      ))}
    </svg>
  );
}

/**
 * About's face on the slab: the last year on GitHub, exactly as the public profile shows it. Without
 * data (no successful fetch yet) it is a plain card linking the profile, never an empty grid.
 * The link is for the pointer only; the closing section's footer carries the same link for keyboards.
 */
export function GithubFace({ data }: { data: Contributions | null }) {
  const profile = site.github.replace(/^https:\/\//, '');
  return (
    <div className={styles.face}>
      <p className={styles.head}>GitHub · {site.githubHandle}</p>
      {data && <Calendar days={data.days} />}
      <div className={styles.foot}>
        {data && (
          <p data-github-total className={styles.total}>
            {data.total.toLocaleString('en-US')} contributions in the last year
          </p>
        )}
        <a href={site.github} tabIndex={-1} className={styles.link}>
          {profile}
        </a>
      </div>
    </div>
  );
}

/** What the slab announces for the face. */
export const githubFaceLabel = (data: Contributions | null) =>
  data
    ? `GitHub: ${data.total.toLocaleString('en-US')} contributions in the last year`
    : `GitHub profile: ${site.githubHandle}`;
