import { WIDEST_GAP } from '@/types/settings';

/** Room under each circle for event marks. */
export const MARK_SPACE = 10;
/** Smaller circles could no longer hold a number. */
const SMALLEST = 22;
/** How much higher than usual a week may get, so that the month still fits on the screen. */
const SPARE = 6;

export interface Measures {
  /** Of a circle. */
  size: number;
  /** From one circle to the next, across. Left out when the days share the width. */
  column?: number;
  /** From one week to the next. */
  row: number;
}

/** The largest space that still leaves room for the smallest circles. */
export const widestGap = (width: number): number => Math.max(0, Math.min(WIDEST_GAP, Math.floor((width - 7 * SMALLEST) / 6)));

/**
 * The calendar for a chosen space between its days, or without one spread over the width. Where the
 * space leaves too little room, the circles get smaller.
 */
export function measureMonth(width: number, usualRow: number, gap: number | null): Measures {
  if (gap === null) return { size: usualRow - MARK_SPACE, row: usualRow };
  const space = Math.min(gap, widestGap(width));
  const size = Math.floor(Math.max(SMALLEST, Math.min((width - 6 * space) / 7, usualRow - Math.min(space, MARK_SPACE))));
  return { size, column: size + space, row: size + Math.min(space, Math.max(0, usualRow + SPARE - size)) };
}
