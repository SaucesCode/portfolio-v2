/** The dial is drawn in a 340 x 150 box with its pivot at (170, 140); angles are degrees from straight up. */
export const DIAL_PIVOT = { x: 170, y: 140 } as const;

/** The arc the ticks stand on, from -90 to 90 degrees at radius 130. */
export const DIAL_ARC = 'M 40 140 A 130 130 0 0 1 300 140';

/** The point at `radius` from the pivot along `angle`, rounded as the drawing has always been. */
export function pointOnDial(angle: number, radius: number): [number, number] {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [+(DIAL_PIVOT.x + radius * Math.cos(rad)).toFixed(2), +(DIAL_PIVOT.y + radius * Math.sin(rad)).toFixed(2)];
}

/** Ticks every 5 degrees from -80 to 80; every 40 degrees a long one. */
export function dialTicks(): { key: number; from: [number, number]; to: [number, number]; long: boolean }[] {
  return Array.from({ length: 33 }, (_, i) => {
    const angle = -80 + i * 5;
    const long = angle % 40 === 0;
    return { key: angle, from: pointOnDial(angle, long ? 112 : 120), to: pointOnDial(angle, 128), long };
  });
}
