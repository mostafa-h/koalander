import { timeOnDay, clockOnDay } from '@/features/events/describe';
import type { Language } from '@/i18n/language';
import type { CalendarEvent, DayKey } from '@/types/event';
import type { DayOccasion } from '@/types/occasion';
import { eventSpan } from '@/utils/calendar';
import { shiftDay } from '@/utils/days';

/** An event or occasion worded for one day, as the date widget shows it. */
export interface WidgetPlan {
  title: string;
  isOccasion: boolean;
  /** When it happens, in words. Empty for occasions. */
  time: string;
  /** The start in parts, to be set large. Empty when it does not start at a time on that day. */
  hour: string;
  minute: string;
  half: string;
  /** The moment from which it no longer matters, or null when it lasts all day. */
  ends: number | null;
}

/** How far the widget knows the plans, so that it stays right while the app is closed. */
export const planRange = (today: DayKey) => ({ from: shiftDay(today, -31), to: shiftDay(today, 62) });

/** Occasions first, then the events in their order. */
export function plansOf(day: DayKey, events: CalendarEvent[], occasions: DayOccasion[], hour24: boolean, language: Language): WidgetPlan[] {
  return [
    ...occasions.map(({ name }) => ({ title: name, isOccasion: true, time: '', hour: '', minute: '', half: '', ends: null })),
    ...events.map((event) => {
      const { start, end } = timeOnDay(event, day, hour24, language);
      const clock = clockOnDay(event, day, hour24, language);
      return {
        title: event.title,
        isOccasion: false,
        time: end === null ? start : `${start}${clock ? ` ${language.t.dash}` : ''} ${end}`,
        hour: clock?.hour ?? '',
        minute: clock?.minute ?? '',
        half: clock?.half ?? '',
        // An event without a length matters until it begins.
        ends: event.isAllDay || eventSpan(event).last !== day ? null : event.endAt,
      };
    }),
  ];
}

/** Every day with plans. */
export function plansByDay(events: Map<DayKey, CalendarEvent[]>, occasions: Map<DayKey, DayOccasion[]>, hour24: boolean, language: Language): Record<DayKey, WidgetPlan[]> {
  const days = [...new Set([...events.keys(), ...occasions.keys()])].sort();
  return Object.fromEntries(days.map((day) => [day, plansOf(day, events.get(day) ?? [], occasions.get(day) ?? [], hour24, language)]));
}

/** What is not over yet. */
export const stillAhead = (plans: WidgetPlan[], now: number): WidgetPlan[] => plans.filter((plan) => plan.ends === null || plan.ends > now);
