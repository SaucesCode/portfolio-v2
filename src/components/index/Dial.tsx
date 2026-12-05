'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { DialFilter } from '@/lib/project-index';
import { setNeedle, swingNeedle } from './motion';
import styles from './Dial.module.css';

const stops: { filter: DialFilter; label: string }[] = [
  { filter: 'software', label: 'SYSTEMS' },
  { filter: 'all', label: 'ALL' },
  { filter: 'web', label: 'WEBSITES' },
];

export const needleAngle: Record<DialFilter, number> = { software: -60, all: 0, web: 60 };

/** The pivot sits at (170, 140) in the 340 x 150 drawing; ticks every 5 degrees, long ones every 40. */
const ticks = Array.from({ length: 33 }, (_, i) => {
  const angle = -80 + i * 5;
  const rad = ((angle - 90) * Math.PI) / 180;
  const long = angle % 40 === 0;
  const [r1, r2] = [long ? 112 : 120, 128];
  const at = (r: number) => [+(170 + r * Math.cos(rad)).toFixed(2), +(140 + r * Math.sin(rad)).toFixed(2)];
  return { key: angle, from: at(r1), to: at(r2), long };
});

const snap = (angle: number): DialFilter => (angle < -30 ? 'software' : angle > 30 ? 'web' : 'all');

interface Props {
  filter: DialFilter;
  counts: Record<DialFilter, number>;
  onChange: (filter: DialFilter) => void;
}

/** Systems, everything or websites: a radio group drawn as a dial. Click a stop, drag the needle or use the arrow keys. */
export function Dial({ filter, counts, onChange }: Props) {
  const faceRef = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const needleRef = useRef<SVGGElement>(null);
  const dragging = useRef(false);
  // React sets the needle once; after that the needle is moved directly, so a render never interrupts a swing.
  const [firstAngle] = useState(() => needleAngle[filter]);
  const settled = useRef(filter);

  useEffect(() => setNeedle(needleRef.current!, firstAngle), [firstAngle]);

  useEffect(() => {
    if (settled.current === filter) return;
    settled.current = filter;
    swingNeedle(needleRef.current!, needleAngle[filter]);
  }, [filter]);

  const angleAt = (event: PointerEvent) => {
    const box = faceRef.current!.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height * (140 / 150);
    const degrees = (Math.atan2(event.clientX - x, y - event.clientY) * 180) / Math.PI;
    return Math.max(-80, Math.min(80, degrees));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const at = stops.findIndex((s) => s.filter === filter);
    const next = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: stops.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const clamped = Math.max(0, Math.min(stops.length - 1, next));
    onChange(stops[clamped].filter);
    buttons.current[clamped]?.focus();
  };

  return (
    <div className={styles.dial} role="radiogroup" aria-label="Show systems, everything, or websites" onKeyDown={onKeyDown}>
      <div
        ref={faceRef}
        className={styles.face}
        data-dial-face
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragging.current = true;
          setNeedle(needleRef.current!, angleAt(event));
        }}
        onPointerMove={(event) => dragging.current && setNeedle(needleRef.current!, angleAt(event))}
        onPointerUp={(event) => {
          if (!dragging.current) return;
          dragging.current = false;
          const next = snap(angleAt(event));
          // Released on the stop it was already at: settle back onto it.
          if (next === filter) swingNeedle(needleRef.current!, needleAngle[filter]);
          onChange(next);
        }}
        onPointerCancel={() => {
          dragging.current = false;
          swingNeedle(needleRef.current!, needleAngle[filter]);
        }}
      >
        <svg viewBox="0 0 340 150" aria-hidden>
          {ticks.map((tick) => (
            <line
              key={tick.key}
              x1={tick.from[0]}
              y1={tick.from[1]}
              x2={tick.to[0]}
              y2={tick.to[1]}
              stroke="currentColor"
              strokeWidth={1}
              opacity={tick.long ? 0.8 : 0.4}
            />
          ))}
          <path d="M 40 140 A 130 130 0 0 1 300 140" fill="none" stroke="currentColor" strokeWidth={1} opacity={0.4} />
          <g ref={needleRef} className={styles.needle} data-needle style={{ transform: `rotate(${firstAngle}deg)` }}>
            <line x1={170} y1={140} x2={170} y2={28} stroke="currentColor" strokeWidth={1.5} />
            <circle cx={170} cy={28} r={4} fill="currentColor" />
          </g>
          <circle cx={170} cy={140} r={7} fill="none" stroke="currentColor" strokeWidth={1.5} />
        </svg>
      </div>
      {stops.map((stop, i) => (
        <button
          key={stop.filter}
          ref={(el) => {
            buttons.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={filter === stop.filter}
          tabIndex={filter === stop.filter ? 0 : -1}
          className={styles.stop}
          data-stop={stop.filter}
          onClick={() => onChange(stop.filter)}
        >
          {stop.label}
          <sup aria-hidden>{counts[stop.filter]}</sup>
          <span className="sr-only">, {counts[stop.filter]} projects</span>
        </button>
      ))}
    </div>
  );
}
