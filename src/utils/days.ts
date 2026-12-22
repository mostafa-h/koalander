import { addDays, format, parseISO } from 'date-fns';

import type { DayKey } from '@/types/event';

export const toDayKey = (date: Date | number): DayKey => format(date, 'yyyy-MM-dd');

/** Local midnight at the start of the day. */
export const fromDayKey = (day: DayKey): Date => parseISO(day);

/** Moves by calendar days, so 23- and 25-hour days are handled. */
export const shiftDay = (day: DayKey, amount: number): DayKey => toDayKey(addDays(fromDayKey(day), amount));

export const startOfDayMs = (day: DayKey): number => fromDayKey(day).getTime();
