import { differenceInCalendarDays } from 'date-fns';
import { z } from 'zod';

import type { Messages } from '@/i18n/en';
import type { CalendarEvent, DayKey, EventDraft } from '@/types/event';
import { fromDayKey, shiftDay, toDayKey } from '@/utils/days';
import { atMinutes, minutesOf, MINUTES_PER_DAY } from '@/utils/time';

export type FormProblem = keyof Messages['problems'];
// Messages are keys, so they can be shown in any language.
const problem = (key: FormProblem) => key;

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(1, problem('titleMissing')).max(200, problem('titleLong')),
    description: z.string().trim().max(10000, problem('descriptionLong')),
    isAllDay: z.boolean(),
    startDay: z.string(),
    startMinutes: z.number(),
    endDay: z.string(),
    endMinutes: z.number(),
    categoryId: z.string().nullable(),
  })
  .refine(
    (v) => (v.isAllDay ? v.endDay >= v.startDay : atMinutes(v.endDay, v.endMinutes) >= atMinutes(v.startDay, v.startMinutes)),
    { path: ['endDay'], message: problem('endBeforeStart') },
  );

export type EventFormValues = z.infer<typeof eventFormSchema>;

const WORKDAY_START = 9 * 60;
const DEFAULT_LENGTH = 60;

/**
 * Suggests the first free hour: after now for today, from 9:00 for other days.
 * Falls back to the earliest candidate when the day is full.
 */
export function suggestStart(day: DayKey, events: CalendarEvent[], now: number): number {
  const earliest = day === toDayKey(now) ? Math.ceil((minutesOf(now) + 1) / 30) * 30 : WORKDAY_START;
  const first = Math.min(earliest, MINUTES_PER_DAY - 30);
  for (let start = first; start <= MINUTES_PER_DAY - DEFAULT_LENGTH; start += 30) {
    const from = atMinutes(day, start);
    const to = atMinutes(day, start + DEFAULT_LENGTH);
    if (!events.some((e) => !e.isAllDay && e.startAt < to && e.endAt > from)) return start;
  }
  return first;
}

export function newEventValues(day: DayKey, startMinutes: number): EventFormValues {
  const end = startMinutes + DEFAULT_LENGTH;
  return {
    title: '',
    description: '',
    isAllDay: false,
    startDay: day,
    startMinutes,
    endDay: end >= MINUTES_PER_DAY ? shiftDay(day, 1) : day,
    endMinutes: end % MINUTES_PER_DAY,
    categoryId: null,
  };
}

export function eventToValues(event: CalendarEvent): EventFormValues {
  const common = { title: event.title, description: event.description, categoryId: event.categoryId };
  if (event.isAllDay) {
    // Sensible times in case the event is switched to a timed one.
    return { ...common, isAllDay: true, startDay: event.startDate, endDay: event.endDate, startMinutes: WORKDAY_START, endMinutes: WORKDAY_START + DEFAULT_LENGTH };
  }
  return {
    ...common,
    isAllDay: false,
    startDay: toDayKey(event.startAt),
    startMinutes: minutesOf(event.startAt),
    endDay: toDayKey(event.endAt),
    endMinutes: minutesOf(event.endAt),
  };
}

export function valuesToDraft(values: EventFormValues, timeZone: string): EventDraft {
  const common = { title: values.title, description: values.description, categoryId: values.categoryId, timeZone };
  return values.isAllDay
    ? { ...common, isAllDay: true, startDate: values.startDay, endDate: values.endDay }
    : { ...common, isAllDay: false, startAt: atMinutes(values.startDay, values.startMinutes), endAt: atMinutes(values.endDay, values.endMinutes) };
}

type Span = Pick<EventFormValues, 'startDay' | 'startMinutes' | 'endDay' | 'endMinutes'>;

/** Moves the end along with the start, so changing the start keeps the length. */
export function moveStart(current: Span, startDay: DayKey, startMinutes: number): Span {
  const days = differenceInCalendarDays(fromDayKey(current.endDay), fromDayKey(current.startDay));
  const length = Math.max(0, days * MINUTES_PER_DAY + current.endMinutes - current.startMinutes);
  const end = startMinutes + length;
  return {
    startDay,
    startMinutes,
    endDay: shiftDay(startDay, Math.floor(end / MINUTES_PER_DAY)),
    endMinutes: end % MINUTES_PER_DAY,
  };
}
