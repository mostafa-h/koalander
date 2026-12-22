import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import type { Language } from '@/i18n/language';
import type { DayKey } from '@/types/event';
import type { DayOccasion, Occasion } from '@/types/occasion';
import type { CalendarId } from '@/types/settings';
import { calendarSystems } from '@/utils/calendarSystem';
import { fromDayKey, shiftDay } from '@/utils/days';

import { nameIn } from './occasionFile';
import { readyMade } from './readyMade';

interface Sources {
  own: Occasion[];
  imported: OccasionSource[];
  /** Which ready-made sets to include, by the calendar they belong to. */
  sets: Record<CalendarId, boolean>;
  language: Language;
}

/** Every occasion, filed by date so that looking up a day does not search them all. */
export interface OccasionIndex {
  yearly: Record<CalendarId, Map<number, DayOccasion[]>>;
  once: Map<DayKey, DayOccasion[]>;
  fireFestival: DayOccasion | null;
}

const CALENDARS: CalendarId[] = ['shamsi', 'gregorian'];
const TUESDAY = 2;
const LONGEST_MONTH = 31;
const slot = (month: number, day: number) => month * 100 + day;

function file<K>(map: Map<K, DayOccasion[]>, key: K, occasion: DayOccasion) {
  const list = map.get(key);
  if (list) list.push(occasion);
  else map.set(key, [occasion]);
}

export function indexOccasions({ own, imported, sets, language }: Sources): OccasionIndex {
  const yearly: OccasionIndex['yearly'] = { shamsi: new Map(), gregorian: new Map() };
  const once: OccasionIndex['once'] = new Map();
  const names = language.t.occasionNames;
  for (const o of own) file(yearly[o.calendar], slot(o.month, o.day), { key: o.id, name: o.name, isHoliday: false, isOwn: true });
  for (const { id, content, isShown } of imported) {
    if (!isShown) continue;
    content.occasions.forEach(({ name, calendar, year, month, day, isHoliday }, index) => {
      const occasion: DayOccasion = { key: `${id}:${index}`, name: nameIn(name, language.id), isHoliday, isOwn: false };
      if (year === null) file(yearly[calendar], slot(month, day), occasion);
      else file(once, calendarSystems[calendar].toDay(year, month, day), occasion);
    });
  }
  for (const id of CALENDARS) {
    if (!sets[id]) continue;
    for (const o of readyMade[id]) file(yearly[id], slot(o.month, o.day), { key: o.name, name: names[o.name], isHoliday: o.isHoliday ?? false, isOwn: false });
  }
  return { yearly, once, fireFestival: sets.shamsi ? { key: 'fireFestival', name: names.fireFestival, isHoliday: false, isOwn: false } : null };
}

/** The evening before the last Wednesday of the Shamsi year. */
function isFireFestival(day: DayKey): boolean {
  if (fromDayKey(day).getDay() !== TUESDAY) return false;
  const yearOf = (offset: number) => calendarSystems.shamsi.partsOf(shiftDay(day, offset)).year;
  return yearOf(1) !== yearOf(8);
}

/** The same day often appears in several sets; it is shown once, as a holiday if any of them says so. */
function withoutRepeats(found: DayOccasion[]): DayOccasion[] {
  const byName = new Map<string, DayOccasion>();
  for (const occasion of found) {
    const same = byName.get(occasion.name);
    byName.set(occasion.name, same ? { ...same, isHoliday: same.isHoliday || occasion.isHoliday, isOwn: same.isOwn || occasion.isOwn } : occasion);
  }
  return [...byName.values()].sort((a, b) => Number(b.isOwn) - Number(a.isOwn));
}

/** Lists the occasions on each day of a range. Days without any are left out. */
export function occasionsByDay(from: DayKey, to: DayKey, { yearly, once, fireFestival }: OccasionIndex): Map<DayKey, DayOccasion[]> {
  const result = new Map<DayKey, DayOccasion[]>();
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    const found = [...(once.get(day) ?? [])];
    for (const id of CALENDARS) {
      const calendar = calendarSystems[id];
      const { year, month, day: date } = calendar.partsOf(day);
      // The 30th of Esfand and 29th of February move to the last day in shorter years.
      const last = date === calendar.daysInMonth(year, month) ? LONGEST_MONTH : date;
      for (let d = date; d <= last; d++) found.push(...(yearly[id].get(slot(month, d)) ?? []));
    }
    if (fireFestival && isFireFestival(day)) found.push(fireFestival);
    if (found.length > 0) result.set(day, withoutRepeats(found));
  }
  return result;
}
