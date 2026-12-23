import type { Language } from '@/i18n/language';
import type { CalendarEvent, DayKey } from '@/types/event';
import { eventSpan } from '@/utils/calendar';
import { formatDay, type CalendarSystem } from '@/utils/calendarSystem';
import { toDayKey } from '@/utils/days';
import { formatTime, minutesOf } from '@/utils/time';

/** The time column in the agenda, as seen from one particular day. */
export function timeOnDay(event: CalendarEvent, day: DayKey, hour24: boolean, language: Language): { start: string; end: string | null } {
  const { t } = language;
  if (event.isAllDay) return { start: t.allDay, end: null };
  const { first, last } = eventSpan(event);
  const start = formatTime(event.startAt, hour24, language);
  const end = formatTime(event.endAt, hour24, language);
  if (first === last) return { start, end: event.endAt === event.startAt ? null : end };
  if (day === first) return { start, end: null };
  if (day === last) return { start: t.until, end };
  return { start: t.allDay, end: null };
}

/** The start of an event in parts, to be set large. Null when it does not begin at a time on that day. */
export function clockOnDay(event: CalendarEvent, day: DayKey, hour24: boolean, { digits, am, pm }: Language): { hour: string; minute: string; half: string | null } | null {
  if (event.isAllDay || eventSpan(event).first !== day) return null;
  const minutes = minutesOf(event.startAt);
  const hour = Math.floor(minutes / 60);
  return { hour: digits(hour24 ? hour : hour % 12 || 12), minute: digits(String(minutes % 60).padStart(2, '0')), half: hour24 ? null : hour < 12 ? am : pm };
}

/** An event of a day, read aloud. */
export function spokenEvent(event: CalendarEvent, day: DayKey, hour24: boolean, language: Language, category: string | undefined): string {
  const { start, end } = timeOnDay(event, day, hour24, language);
  return [event.title, start + (end ? ` ${language.t.to} ${end}` : ''), category].filter(Boolean).join(language.listSeparator);
}

/** One or two lines describing when an event happens. */
export function describeWhen(event: CalendarEvent, hour24: boolean, calendar: CalendarSystem, language: Language): string[] {
  const { t } = language;
  const longDay = (day: DayKey) => formatDay(day, calendar, language, { weekday: 'long', year: true });
  if (event.isAllDay) {
    return event.startDate === event.endDate
      ? [longDay(event.startDate), t.allDay]
      : [`${longDay(event.startDate)} ${t.dash}`, longDay(event.endDate)];
  }
  const { first, last } = eventSpan(event);
  const start = formatTime(event.startAt, hour24, language);
  const end = formatTime(event.endAt, hour24, language);
  if (event.startAt === event.endAt) return [longDay(first), start];
  if (first === last) return [longDay(first), `${start} ${t.dash} ${end}`];
  return [`${longDay(first)}${language.listSeparator}${start} ${t.dash}`, `${longDay(toDayKey(event.endAt))}${language.listSeparator}${end}`];
}
