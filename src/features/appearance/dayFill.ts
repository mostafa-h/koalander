import type { Palette } from '@/theme/tokens';
import type { DayFill, Gradient } from '@/types/settings';
import { contrast, mix } from '@/utils/color';

/** From the first of these days to the last: how strong the color is, from 0 to 1. */
type Run = readonly [color: 'primary' | 'accent', first: number, last: number];

const RUNS: Record<Gradient, { past: Run; coming: Run }> = {
  gentle: { past: ['primary', 0.5, 1], coming: ['primary', 0.3, 0.1] },
  fade: { past: ['primary', 0.1, 1], coming: ['primary', 1, 0.1] },
  light: { past: ['primary', 0.1, 1], coming: ['primary', 0.4, 0.1] },
  two: { past: ['primary', 0.1, 1], coming: ['accent', 0.85, 0.1] },
  accent: { past: ['accent', 0.1, 0.9], coming: ['accent', 0.9, 0.1] },
  reverse: { past: ['primary', 1, 0.1], coming: ['primary', 0.1, 1] },
};

/** Whether days around the chosen one can look almost like it. */
export const isNearAccent = (fill: DayFill): boolean => fill === 'two' || fill === 'accent';

/**
 * The color of a day of the month in a gradient, or null for today, which is marked in its own way.
 * `today` is 0 in the months to come, and past the last day in those that are over.
 */
export function shadeOf(fill: Gradient, colors: Palette, day: number, today: number, daysInMonth: number): string | null {
  if (day === today) return null;
  const isPast = day < today;
  const [color, first, last] = RUNS[fill][isPast ? 'past' : 'coming'];
  const steps = (isPast ? today - 1 : daysInMonth - today) - 1;
  // A single day is the one beside today.
  const part = steps === 0 ? (isPast ? 1 : 0) : (isPast ? day - 1 : day - today - 1) / steps;
  return mix(colors.background, colors[color], first + (last - first) * part);
}

/** The app's own light or dark where it can be read, and otherwise black or white. */
export function numberOn(shade: string, colors: Palette): string {
  const best = (a: string, b: string) => (contrast(a, shade) >= contrast(b, shade) ? a : b);
  const own = best(colors.primary, colors.onPrimary);
  return contrast(own, shade) >= 4.5 ? own : best('#000000', '#FFFFFF');
}
