import { animate, stagger } from 'animejs';

/** Read at call time, so a visitor who changes the setting mid-visit is respected. */
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const done = (run: (onComplete: () => void) => void) => new Promise<void>((resolve) => run(resolve));
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Hands rows back to the stylesheet once anime.js has written its last frame. */
const settle = async (rows: HTMLElement[]) => {
  await nextFrame();
  rows.forEach((row) => {
    row.style.removeProperty('transform');
    row.style.removeProperty('opacity');
  });
};

/** Turns the slab half a revolution to `toDegrees`, lifting it toward the viewer on the way. */
export function flipSlab(spin: HTMLElement, toDegrees: number): Promise<void> {
  return done((onComplete) =>
    animate(spin, {
      rotateY: toDegrees,
      translateZ: [
        { to: 40, duration: 300, ease: 'outSine' },
        { to: 0, duration: 300, ease: 'inSine' },
      ],
      duration: 600,
      ease: 'outExpo',
      onComplete,
    }),
  );
}

/**
 * Filters the list as a FLIP: leaving rows slide out, then `commit` changes what is listed, then
 * rows that stayed close up from where they were and new rows slide in.
 */
export async function reorderRows(list: HTMLElement, leaving: HTMLElement[], commit: () => void): Promise<void> {
  const rows = () => [...list.querySelectorAll<HTMLElement>(':scope > li:not([hidden])')];
  if (prefersReducedMotion()) return commit();

  const before = new Map(rows().map((row) => [row, row.getBoundingClientRect().top]));
  if (leaving.length) {
    await done((onComplete) =>
      animate(leaving, { opacity: [1, 0], translateX: [0, 40], duration: 260, delay: stagger(30), ease: 'inQuad', onComplete }),
    );
  }
  commit();
  // Leaving rows are hidden now; the rest must start moving in this same frame, so this is not awaited.
  void settle(leaving);

  const after = rows();
  const entering = after.filter((row) => !before.has(row));
  const staying = after.filter((row) => before.has(row));
  const moves = staying.map((row) => ({ row, dy: before.get(row)! - row.getBoundingClientRect().top })).filter((m) => Math.abs(m.dy) > 0.5);
  await Promise.all([
    ...moves.map(({ row, dy }) =>
      done((onComplete) => animate(row, { translateY: [dy, 0], duration: 620, ease: 'outExpo', onComplete })),
    ),
    entering.length
      ? done((onComplete) =>
          animate(entering, {
            opacity: [0, 1],
            translateX: [-40, 0],
            duration: 520,
            delay: stagger(60),
            ease: 'outExpo',
            onComplete,
          }),
        )
      : Promise.resolve(),
  ]);
  await settle(after);
}

const needles = new WeakMap<SVGGElement, { angle: number; stop?: () => void }>();

/** Sets the needle without motion (dragging, first paint, reduced motion). */
export function setNeedle(needle: SVGGElement, degrees: number): void {
  const state = needles.get(needle);
  state?.stop?.();
  needles.set(needle, { angle: degrees });
  needle.style.transform = `rotate(${degrees}deg)`;
}

/** Swings the needle to a stop with a little overshoot, as a sprung pointer would. */
export function swingNeedle(needle: SVGGElement, degrees: number): void {
  if (prefersReducedMotion()) return setNeedle(needle, degrees);
  const state = needles.get(needle) ?? { angle: 0 };
  state.stop?.();
  const value = { angle: state.angle };
  const animation = animate(value, {
    angle: degrees,
    duration: 900,
    ease: 'outElastic(1, .55)',
    onUpdate: () => {
      state.angle = value.angle;
      needle.style.transform = `rotate(${value.angle.toFixed(2)}deg)`;
    },
    onComplete: () => {
      state.angle = degrees;
      needle.style.transform = `rotate(${degrees}deg)`;
    },
  });
  state.stop = () => animation.pause();
  needles.set(needle, state);
}

/**
 * The slab leans toward the pointer and floats slowly. Runs only while `target` is on screen;
 * returns a function that stops it and puts the slab back at rest.
 */
export function startTilt(target: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const canHover = window.matchMedia('(hover: hover)').matches;
  const pointer = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let frame = 0;
  let visible = false;

  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX / innerWidth - 0.5;
    pointer.y = event.clientY / innerHeight - 0.5;
  };
  const tick = (time: number) => {
    now.x += (pointer.x - now.x) * 0.06;
    now.y += (pointer.y - now.y) * 0.06;
    const float = Math.sin(time / 1100) * 6;
    target.style.transform = `translateY(${float.toFixed(2)}px) rotateX(${(5 - now.y * 14).toFixed(2)}deg) rotateY(${(-14 + now.x * 20).toFixed(2)}deg)`;
    frame = requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(tick);
  });

  observer.observe(target);
  if (canHover) window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', onMove);
    target.style.removeProperty('transform');
  };
}
