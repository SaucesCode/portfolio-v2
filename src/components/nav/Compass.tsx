'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { SectionId } from '@/lib/scroll-index/lines';
import { useActiveLine } from '../home/ActiveLine';
import { DIAL_ARC, dialTicks, pointOnDial } from '../index/dial-geometry';
import { setNeedle, swingNeedle } from '../index/motion';
import styles from './Compass.module.css';

export const compassAngle: Record<SectionId, number> = { index: -60, services: -30, process: 0, about: 30, contact: 60 };

const sections: { id: SectionId; label: string }[] = [
  { id: 'index', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'process', label: 'Process' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

const ticks = dialTicks();

/**
 * Each section's letter sits this far from the pivot, in pixels: outside the small dial's arc, where
 * neighbours 30 degrees apart are still a full 44 px target apart.
 */
const LETTER_RADIUS = 88;

function letterPosition(angle: number): CSSProperties {
  const rad = (angle * Math.PI) / 180;
  return {
    left: `calc(50% + ${(LETTER_RADIUS * Math.sin(rad)).toFixed(1)}px)`,
    top: `calc(var(--pivot-y) - ${(LETTER_RADIUS * Math.cos(rad)).toFixed(1)}px)`,
  };
}

/**
 * The index's dial, small, in the bottom-left corner once the dial itself has scrolled away. Its five
 * ticks are the page's sections; the needle swings to the one holding the active line, and each tick
 * is a link there. The readout names the section the needle or the pointer is on.
 */
export function Compass() {
  const { line } = useActiveLine();
  const needleRef = useRef<SVGGElement>(null);
  const [shown, setShown] = useState(false);
  const [pointed, setPointed] = useState<SectionId | null>(null);
  // As on the dial, React places the needle once; after that it is moved directly so a render never cuts a swing.
  const [firstAngle] = useState(() => compassAngle[line.section]);
  const settled = useRef(line.section);

  useEffect(() => setNeedle(needleRef.current!, firstAngle), [firstAngle]);

  useEffect(() => {
    if (settled.current === line.section) return;
    settled.current = line.section;
    swingNeedle(needleRef.current!, compassAngle[line.section]);
  }, [line.section]);

  // Shown once the dial has gone up past the strip under the site bar (where only its pivot would
  // still peek out); a dial still below the fold, on a short window, does not count.
  useEffect(() => {
    const dial = document.querySelector('[data-dial]');
    if (!dial) return;
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting && entry.boundingClientRect.top < 0), {
      rootMargin: '-12% 0px 0px 0px',
    });
    observer.observe(dial);
    return () => observer.disconnect();
  }, []);

  const readout = sections.find((s) => s.id === (pointed ?? line.section))!.label;

  return (
    <nav aria-label="Sections" className={styles.compass} data-shown={shown || undefined}>
      <svg className={styles.drawing} viewBox="0 0 340 150" aria-hidden>
        {ticks.map((tick) => (
          <line
            key={tick.key}
            x1={tick.from[0]}
            y1={tick.from[1]}
            x2={tick.to[0]}
            y2={tick.to[1]}
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            opacity={0.35}
          />
        ))}
        <path d={DIAL_ARC} fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.35} />
        {sections.map(({ id }) => {
          const [from, to] = [pointOnDial(compassAngle[id], 112), pointOnDial(compassAngle[id], 146)];
          return (
            <line key={id} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          );
        })}
        <g ref={needleRef} className={styles.needle} style={{ transform: `rotate(${firstAngle}deg)` }}>
          <line x1={170} y1={140} x2={170} y2={28} stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          <circle cx={170} cy={28} r={7} fill="currentColor" />
        </g>
        <circle cx={170} cy={140} r={12} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <ul className={styles.letters}>
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-label={label}
              aria-current={line.section === id ? 'location' : undefined}
              className={styles.letter}
              style={letterPosition(compassAngle[id])}
              onPointerEnter={() => setPointed(id)}
              onPointerLeave={() => setPointed(null)}
              onFocus={() => setPointed(id)}
              onBlur={() => setPointed(null)}
            >
              {label[0]}
            </a>
          </li>
        ))}
      </ul>
      <p className={styles.readout} aria-hidden>
        {readout}
      </p>
    </nav>
  );
}
