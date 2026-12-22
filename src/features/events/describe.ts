import type { CalendarEvent, DayKey } from '@/types/event';
import { eventSpan } from '@/utils/calendar';
import { formatDay, type CalendarSystem } from '@/utils/calendarSystem';
import { toDayKey } from '@/utils/days';
import { formatTime } from '@/utils/time';

/** The time column in the agenda, as seen from one particular day. */
export function timeOnDay(event: CalendarEvent, day: DayKey, hour24: boolean): { start: string; end: string | null } {
  if (event.isAllDay) return { start: 'All day', end: null };
  const { first, last } = eventSpan(event);
  const start = formatTime(event.startAt, hour24);
  const end = formatTime(event.endAt, hour24);
  if (first === last) return { start, end: event.endAt === event.startAt ? null : end };
  if (day === first) return { start, end: null };
  if (day === last) return { start: 'Until', end };
  return { start: 'All day', end: null };
}

/** One or two lines describing when an event happens. */
export function describeWhen(event: CalendarEvent, hour24: boolean, calendar: CalendarSystem): string[] {
  const longDay = (day: DayKey) => formatDay(day, calendar, { weekday: 'long', year: true });
  if (event.isAllDay) {
    return event.startDate === event.endDate
      ? [longDay(event.startDate), 'All day']
      : [`${longDay(event.startDate)} –`, longDay(event.endDate)];
  }
  const { first, last } = eventSpan(event);
  const start = formatTime(event.startAt, hour24);
  const end = formatTime(event.endAt, hour24);
  if (event.startAt === event.endAt) return [longDay(first), start];
  if (first === last) return [longDay(first), `${start} – ${end}`];
  return [`${longDay(first)}, ${start} –`, `${longDay(toDayKey(event.endAt))}, ${end}`];
}
