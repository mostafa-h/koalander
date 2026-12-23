import type { ClockFont } from '@/types/settings';

export type ClockFace = ClockFont | 'persian';

/** None of the Latin fonts has Persian digits, so Persian starts with a face of its own. */
export const clockFace = (font: ClockFont | null, isPersian: boolean): ClockFace => font ?? (isPersian ? 'persian' : 'aladin');
