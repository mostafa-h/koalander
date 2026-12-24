import type { ClockFont, ClockStyle, DayFont, DayStyle, Size } from '@/types/settings';

export type ClockFace = ClockFont | 'persian';
export type DayFace = DayFont | 'persian';

/** None of the Latin fonts has Persian digits, so Persian starts with a face of its own. */
export const clockFace = (font: ClockFont | null, isPersian: boolean): ClockFace => font ?? (isPersian ? 'persian' : 'aladin');
export const dayFace = (font: DayFont | null, isPersian: boolean): DayFace => font ?? (isPersian ? 'persian' : 'inter');

/** The width of each clock, for its height. As in scripts/make-fonts.py. */
export const CLOCK_RATIO: Record<ClockStyle, number> = { stacked: 0.74, line: 2.2, ring: 1, orbit: 1, hands: 1, week: 1.9 };

/** The font file with the numbers of the day dial. */
export function dayFontFamily(face: DayFace): string {
  if (face === 'persian') return 'Vazirmatn_700Bold';
  if (face === 'inter') return 'dial_latin';
  return face === 'latin' ? 'dial_abril' : `dial_${face}`;
}

/** The dial turns by itself, and a month or a year looks the same on the next day. */
export const hasPages = (style: DayStyle): boolean => style !== 'dial' && style !== 'month' && style !== 'year';

/** The clock fills its widget at most; the dial has room to grow. */
export const CLOCK_SCALE: Record<Size, number> = { small: 0.55, medium: 0.7, large: 0.85, largest: 1 };
/** The other styles of the date are pictures that fill their widget at most. */
export const DAY_FIT: Record<Size, number> = { small: 0.7, medium: 0.85, large: 0.93, largest: 1 };
export const DAY_SCALE: Record<Size, number> = { small: 0.8, medium: 1, large: 1.2, largest: 1.4 };
