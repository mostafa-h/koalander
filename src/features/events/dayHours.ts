import type { CalendarEvent, DayKey } from '@/types/event';
import { atMinutes, MINUTES_PER_DAY } from '@/utils/time';

/** A run of hours in the strip: part of one event, or a single free hour. */
export interface HourRun {
  from: number;
  /** Exclusive. */
  to: number;
  event: CalendarEvent | null;
}

const MORNING = 7;
const NIGHT = 23;

/** The waking hours of a day, stretched when something is earlier or later. An hour belongs to the first event in it. */
export function dayHours(events: CalendarEvent[], day: DayKey): HourRun[] {
  const start = atMinutes(day, 0);
  const end = atMinutes(day, MINUTES_PER_DAY);
  const spans = events.flatMap((event) => {
    if (event.isAllDay || event.startAt >= end || event.endAt < start) return [];
    const from = event.startAt <= start ? 0 : new Date(event.startAt).getHours();
    const last = event.endAt >= end ? 24 : new Date(event.endAt).getHours() + (event.endAt > atMinutes(day, new Date(event.endAt).getHours() * 60) ? 1 : 0);
    return [{ event, from, to: Math.max(last, from + 1) }];
  });
  const first = Math.min(MORNING, ...spans.map((s) => s.from));
  const last = Math.max(NIGHT, ...spans.map((s) => s.to));
  const runs: HourRun[] = [];
  for (let hour = first; hour < last; hour++) {
    const event = spans.find((s) => hour >= s.from && hour < s.to)?.event ?? null;
    const before = runs.at(-1);
    if (event && before?.event === event) before.to = hour + 1;
    else runs.push({ from: hour, to: hour + 1, event });
  }
  return runs;
}
