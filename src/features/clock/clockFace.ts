import type { ClockFont, DayFont, Size } from '@/types/settings';

export type ClockFace = ClockFont | 'persian';
export type DayFace = DayFont | 'persian';

/** None of the Latin fonts has Persian digits, so Persian starts with a face of its own. */
export const clockFace = (font: ClockFont | null, isPersian: boolean): ClockFace => font ?? (isPersian ? 'persian' : 'aladin');
export const dayFace = (font: DayFont | null, isPersian: boolean): DayFace => font ?? (isPersian ? 'persian' : 'inter');

/** The font file with the numbers of the day dial. */
export function dayFontFamily(face: DayFace): string {
  if (face === 'persian') return 'Vazirmatn_700Bold';
  if (face === 'inter') return 'dial_latin';
  return face === 'latin' ? 'dial_abril' : `dial_${face}`;
}

/** The clock fills its widget at most; the dial has room to grow. */
export const CLOCK_SCALE: Record<Size, number> = { small: 0.55, medium: 0.7, large: 0.85, largest: 1 };
export const DAY_SCALE: Record<Size, number> = { small: 0.8, medium: 1, large: 1.2, largest: 1.4 };
