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

/** How far the slab turns at rest, toward the side its face looks to. */
const RESTING_TURN = 14;

/**
 * The slab leans toward the pointer and floats slowly. It faces the way `target.dataset.facing`
 * says (toward the text), easing round when that changes. Runs only while `target` is on screen;
 * returns a function that stops it and puts the slab back at rest.
 */
export function startTilt(target: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const canHover = window.matchMedia('(hover: hover)').matches;
  const pointer = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  const restingTurn = () => (target.dataset.facing === 'right' ? RESTING_TURN : -RESTING_TURN);
  let turn = restingTurn();
  let frame = 0;
  let visible = false;

  const onMove = (event: PointerEvent) => {
    pointer.x = event.clientX / innerWidth - 0.5;
    pointer.y = event.clientY / innerHeight - 0.5;
  };
  const tick = (time: number) => {
    now.x += (pointer.x - now.x) * 0.06;
    now.y += (pointer.y - now.y) * 0.06;
    turn += (restingTurn() - turn) * 0.06;
    const float = Math.sin(time / 1100) * 6;
    target.style.transform = `translateY(${float.toFixed(2)}px) rotateX(${(5 - now.y * 14).toFixed(2)}deg) rotateY(${(turn + now.x * 20).toFixed(2)}deg)`;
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

export interface PanelParts {
  /** The visible rows of the list. */
  rows: HTMLElement[];
  /** The slab's stage, moved beside the panel on larger screens. */
  stage: HTMLElement;
  /** Everything that steps back while a project is open: the dial, the statement, the slab's caption. */
  quiet: HTMLElement[];
  panel: HTMLElement;
}

const wide = () => window.matchMedia('(min-width: 820px)').matches;

/** Where the stage goes while a project is open: larger, centred in the left part of the screen. */
function openPose(stage: HTMLElement) {
  const box = stage.getBoundingClientRect();
  const width = Math.min(innerWidth * 0.46, innerHeight * 0.62 * 1.6);
  return {
    translateX: innerWidth * 0.36 - (box.left + box.width / 2),
    translateY: innerHeight * 0.5 - (box.top + box.height / 2),
    scale: width / box.width,
  };
}

const clear = (elements: HTMLElement[], ...properties: string[]) =>
  elements.forEach((el) => properties.forEach((property) => el.style.removeProperty(property)));

const settleParts = async (parts: HTMLElement[]) => {
  await nextFrame();
  clear(parts, 'opacity', 'transform');
};

/**
 * Opens a project in place: the list steps out to the left, the slab moves over and grows, and the
 * panel's parts rise in. Call before the first paint of the panel; it hides the panel's parts at once.
 */
export async function openPanel({ rows, stage, quiet, panel }: PanelParts, instant = prefersReducedMotion()): Promise<void> {
  const parts = [...panel.children] as HTMLElement[];
  const pose = wide() ? openPose(stage) : null;
  if (instant) {
    rows.forEach((row) => (row.style.opacity = '0'));
    quiet.forEach((el) => (el.style.opacity = '0'));
    if (pose) stage.style.transform = `translate(${pose.translateX}px, ${pose.translateY}px) scale(${pose.scale})`;
    return;
  }
  parts.forEach((part) => (part.style.opacity = '0'));
  await Promise.all([
    done((onComplete) => animate(rows, { opacity: 0, translateX: -60, duration: 260, delay: stagger(30), ease: 'inQuad', onComplete })),
    done((onComplete) => animate(quiet, { opacity: 0, duration: 200, ease: 'outQuad', onComplete })),
    pose ? done((onComplete) => animate(stage, { ...pose, duration: 450, ease: 'inOutQuart', onComplete })) : Promise.resolve(),
    done((onComplete) =>
      animate(parts, { opacity: [0, 1], translateY: [24, 0], duration: 300, delay: stagger(50, { start: 250 }), ease: 'outExpo', onComplete }),
    ),
  ]);
  await settleParts(parts);
}

/** Closes the panel: its parts fade, the slab returns and the list steps back in. */
export async function closePanel({ rows, stage, quiet, panel }: PanelParts): Promise<void> {
  const parts = [...panel.children] as HTMLElement[];
  if (prefersReducedMotion()) {
    clear(rows, 'opacity', 'transform');
    clear(quiet, 'opacity');
    clear([stage], 'transform');
    return;
  }
  await done((onComplete) => animate(parts, { opacity: 0, translateY: -12, duration: 200, delay: stagger(20), ease: 'inQuad', onComplete }));
  await Promise.all([
    done((onComplete) => animate(stage, { translateX: 0, translateY: 0, scale: 1, duration: 450, ease: 'inOutQuart', onComplete })),
    done((onComplete) => animate(rows, { opacity: 1, translateX: 0, duration: 300, delay: stagger(35, { start: 120 }), ease: 'outExpo', onComplete })),
    done((onComplete) => animate(quiet, { opacity: 1, duration: 300, delay: 200, ease: 'outQuad', onComplete })),
  ]);
  await nextFrame();
  clear(rows, 'opacity', 'transform');
  clear(quiet, 'opacity');
  clear([stage], 'transform');
}

/** Next project: the panel's parts come back up from faint, so the change reads without a full exit. */
export function refreshPanel(panel: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const parts = [...panel.children] as HTMLElement[];
  animate(parts, { opacity: [0.25, 1], duration: 300, delay: stagger(40), ease: 'outQuad', onComplete: () => void settleParts(parts) });
}
