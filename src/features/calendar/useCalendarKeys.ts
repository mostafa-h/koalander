import type { DayKey } from '@/types/event';

export interface CalendarKeys {
  moveDay: (days: number) => void;
  moveMonth: (months: number) => void;
  today: () => void;
  create: (day?: DayKey) => void;
  search: () => void;
}

/** Keyboard shortcuts exist only in browsers and the Windows app. */
export function useCalendarKeys(_keys: CalendarKeys): void {}
