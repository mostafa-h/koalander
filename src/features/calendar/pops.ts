import settings from '../../../assets/pops.json';

/** How long one circle takes to pop up. */
export const GROW_MS = 320;
/** The size of a circle that has not popped yet. */
export const SEED = 0.22;

/** Circles pop one after another, a week more slowly than a whole month. */
export const rhythmOf = (count: number) => (count > 7 ? settings.month : settings.week);

export const popsLast = (count: number): number => (count - 1) * rhythmOf(count).stagger + GROW_MS;

/** The size of a circle, for how long ago its turn came. It overshoots a little, then settles. */
export function popScale(ms: number): number {
  'worklet';
  const t = Math.max(0, Math.min(1, ms / GROW_MS)) - 1;
  return SEED + (1 - SEED) * (1 + 2.5 * t * t * t + 1.5 * t * t);
}

export interface Pop {
  /** Seconds from the first circle. */
  at: number;
  pitch: number;
}

/** The sound that goes with the circles: pitches climb, with a small bounce. Not one for every circle, which would blur into a buzz. */
export function popNotes(count: number): Pop[] {
  const { stagger, every } = rhythmOf(count);
  const total = Math.ceil(count / every);
  return Array.from({ length: total }, (_, i) => ({
    at: (i * every * stagger) / 1000,
    pitch: (settings.low + ((settings.high - settings.low) * i) / (total - 1)) * (i % 2 === 0 ? 1 : 1.12),
  }));
}
