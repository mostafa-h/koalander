import { getDaysInMonth } from 'date-fns';
import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js';

import type { Language } from '@/i18n/language';
import type { DayKey } from '@/types/event';
import type { CalendarId } from '@/types/settings';

import { fromDayKey } from './days';

/**
 * How days are grouped into months and years. Only display and month arithmetic depend on it:
 * days are always stored as Gregorian `DayKey`s, so switching calendars never changes data.
 */
export interface CalendarSystem {
  id: CalendarId;
  /** `month` runs from 1 to 12. */
  partsOf(day: DayKey): { year: number; month: number; day: number };
  toDay(year: number, month: number, day: number): DayKey;
  daysInMonth(year: number, month: number): number;
}

const toKey = (year: number, month: number, day: number): DayKey =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const splitKey = (day: DayKey) => {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  return { year, month, day: date };
};

export const gregorian: CalendarSystem = {
  id: 'gregorian',
  partsOf: splitKey,
  toDay: toKey,
  daysInMonth: (year, month) => getDaysInMonth(new Date(year, month - 1, 1)),
};

/** The solar Hijri calendar used in Iran, also called Jalali. */
export const shamsi: CalendarSystem = {
  id: 'shamsi',
  partsOf(day) {
    const { year, month, day: date } = splitKey(day);
    const { jy, jm, jd } = toJalaali(year, month, date);
    return { year: jy, month: jm, day: jd };
  },
  toDay(year, month, day) {
    const { gy, gm, gd } = toGregorian(year, month, day);
    return toKey(gy, gm, gd);
  },
  daysInMonth: jalaaliMonthLength,
};

export const calendarSystems: Record<CalendarId, CalendarSystem> = { gregorian, shamsi };

interface DayFormat {
  weekday?: 'long' | 'short';
  month?: 'long' | 'short';
  year?: boolean;
}

/** For example `Tuesday, 1 Dey 1405`. */
export function formatDay(day: DayKey, calendar: CalendarSystem, language: Language, { weekday, month = 'long', year = false }: DayFormat = {}): string {
  const parts = calendar.partsOf(day);
  const names = month === 'long' ? language.months : language.shortMonths;
  const date = language.digits([parts.day, names[calendar.id][parts.month - 1], year ? parts.year : null].filter((part) => part !== null).join(' '));
  if (!weekday) return date;
  const weekdays = weekday === 'long' ? language.weekdays : language.shortWeekdays;
  return `${weekdays[fromDayKey(day).getDay()]}${language.weekdaySeparator}${date}`;
}

export function formatMonth(day: DayKey, calendar: CalendarSystem, language: Language): string {
  const { year, month } = calendar.partsOf(day);
  return `${language.months[calendar.id][month - 1]} ${language.digits(year)}`;
}
