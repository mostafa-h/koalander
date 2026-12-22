import { differenceInCalendarDays, startOfWeek } from 'date-fns';

import type { CalendarEvent, DayKey } from '@/types/event';
import type { WeekStart } from '@/types/settings';

import type { CalendarSystem } from './calendarSystem';
import { fromDayKey, shiftDay, toDayKey } from './days';

/** Any fixed date works: weeks are counted from here. */
const EPOCH = new Date(2000, 0, 1);

/** Months counted from year zero, so any month has a stable page number. */
export const monthIndexOf = (day: DayKey, calendar: CalendarSystem): number => {
  const { year, month } = calendar.partsOf(day);
  return year * 12 + month - 1;
};
export const monthFromIndex = (index: number, calendar: CalendarSystem): DayKey => calendar.toDay(Math.floor(index / 12), (index % 12) + 1, 1);

const weekStartOf = (day: DayKey, weekStartsOn: WeekStart): DayKey => toDayKey(startOfWeek(fromDayKey(day), { weekStartsOn }));
const epochWeek = (weekStartsOn: WeekStart) => startOfWeek(EPOCH, { weekStartsOn });

export const weekIndexOf = (day: DayKey, weekStartsOn: WeekStart): number =>
  Math.floor(differenceInCalendarDays(fromDayKey(day), epochWeek(weekStartsOn)) / 7);
export const weekFromIndex = (index: number, weekStartsOn: WeekStart): DayKey[] => {
  const first = shiftDay(toDayKey(epochWeek(weekStartsOn)), index * 7);
  return Array.from({ length: 7 }, (_, i) => shiftDay(first, i));
};

/** Always six full weeks, so the grid never changes height between months. */
export function monthGrid(month: DayKey, weekStartsOn: WeekStart, calendar: CalendarSystem): DayKey[] {
  const first = weekStartOf(monthFromIndex(monthIndexOf(month, calendar), calendar), weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => shiftDay(first, i));
}

export const isSameMonth = (a: DayKey, b: DayKey, calendar: CalendarSystem): boolean => monthIndexOf(a, calendar) === monthIndexOf(b, calendar);

/** Moves by months while keeping the day where possible: 31 January becomes 28 February. */
export function shiftMonth(day: DayKey, amount: number, calendar: CalendarSystem): DayKey {
  const target = monthIndexOf(day, calendar) + amount;
  const year = Math.floor(target / 12);
  const month = (target % 12) + 1;
  return calendar.toDay(year, month, Math.min(calendar.partsOf(day).day, calendar.daysInMonth(year, month)));
}

/** First and last day an event occupies. Ending exactly at midnight does not count as the next day. */
export function eventSpan(event: CalendarEvent): { first: DayKey; last: DayKey } {
  if (event.isAllDay) return { first: event.startDate, last: event.endDate };
  const lastMoment = event.endAt > event.startAt ? event.endAt - 1 : event.endAt;
  return { first: toDayKey(event.startAt), last: toDayKey(lastMoment) };
}

/** Lists each event under every day it covers within the range. Keeps the incoming order. */
export function groupByDay(events: CalendarEvent[], from: DayKey, to: DayKey): Map<DayKey, CalendarEvent[]> {
  const days = new Map<DayKey, CalendarEvent[]>();
  for (const event of events) {
    const { first, last } = eventSpan(event);
    const stop = last < to ? last : to;
    for (let day = first > from ? first : from; day <= stop; day = shiftDay(day, 1)) {
      const list = days.get(day);
      if (list) list.push(event);
      else days.set(day, [event]);
    }
  }
  return days;
}
