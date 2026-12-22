import type { Language } from '@/i18n/language';
import type { DayKey } from '@/types/event';
import type { DayOccasion, Occasion } from '@/types/occasion';
import type { CalendarId } from '@/types/settings';
import { calendarSystems } from '@/utils/calendarSystem';
import { fromDayKey, shiftDay } from '@/utils/days';

import { readyMade } from './readyMade';

interface Sources {
  own: Occasion[];
  /** Which ready-made sets to include, by the calendar they belong to. */
  sets: Record<CalendarId, boolean>;
  language: Language;
}

const CALENDARS: CalendarId[] = ['shamsi', 'gregorian'];
const TUESDAY = 2;

/** The evening before the last Wednesday of the Shamsi year. */
function isFireFestival(day: DayKey): boolean {
  if (fromDayKey(day).getDay() !== TUESDAY) return false;
  const yearOf = (offset: number) => calendarSystems.shamsi.partsOf(shiftDay(day, offset)).year;
  return yearOf(1) !== yearOf(8);
}

/** Lists the occasions on each day of a range. Days without any are left out. */
export function occasionsByDay(from: DayKey, to: DayKey, { own, sets, language }: Sources): Map<DayKey, DayOccasion[]> {
  const result = new Map<DayKey, DayOccasion[]>();
  const names = language.t.occasionNames;
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    const found: DayOccasion[] = [];
    for (const id of CALENDARS) {
      const calendar = calendarSystems[id];
      const { year, month, day: date } = calendar.partsOf(day);
      const isLast = date === calendar.daysInMonth(year, month);
      for (const o of own) {
        // The 30th of Esfand and 29th of February move to the last day in shorter years.
        if (o.calendar === id && o.month === month && (o.day === date || (isLast && o.day > date))) found.push({ key: o.id, name: o.name, isHoliday: false, isOwn: true });
      }
      if (!sets[id]) continue;
      for (const o of readyMade[id]) {
        if (o.month === month && o.day === date) found.push({ key: o.name, name: names[o.name], isHoliday: o.isHoliday ?? false, isOwn: false });
      }
      if (id === 'shamsi' && isFireFestival(day)) found.push({ key: 'fireFestival', name: names.fireFestival, isHoliday: false, isOwn: false });
    }
    if (found.length > 0) result.set(day, found.sort((a, b) => Number(b.isOwn) - Number(a.isOwn)));
  }
  return result;
}
