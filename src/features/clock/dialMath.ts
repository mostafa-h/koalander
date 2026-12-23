/** Degrees between two days on the dial. */
export const STEP = 25;

/**
 * Where a finger is around the dial, in degrees from its middle line. `x` is measured from the
 * center of the circle toward the numbers, so it works in both reading directions.
 */
export function angleAt(x: number, y: number): number {
  'worklet';
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/** The day the dial comes to rest on, for how far it was turned and how fast, in days a second. */
export function restingDay(turned: number, speed: number): number {
  'worklet';
  const carried = Math.max(-4, Math.min(4, speed * 0.18));
  return Math.round(turned + carried);
}
