import { languages } from '@/i18n/language';
import type { DayKey } from '@/types/event';
import type { Occasion } from '@/types/occasion';
import type { CalendarId } from '@/types/settings';
import { calendarSystems } from '@/utils/calendarSystem';

import { indexOccasions, occasionsByDay } from './occasionsByDay';
import { readyMade } from './readyMade';

const own = (calendar: CalendarId, month: number, day: number): Occasion => ({ id: 'a', name: 'Birthday', calendar, month, day, createdAt: 0, updatedAt: 0 });
const none = { shamsi: false, gregorian: false };
const daysOf = (from: DayKey, to: DayKey, occasion: Occasion) => [...occasionsByDay(from, to, indexOccasions({ own: [occasion], imported: [], sets: none, language: languages.en })).keys()];
const namesOn = (day: DayKey) => occasionsByDay(day, day, indexOccasions({ own: [], imported: [], sets: { shamsi: true, gregorian: true }, language: languages.en })).get(day)?.map((o) => o.name) ?? [];

it('repeats every year in its own calendar', () => {
  expect(daysOf('2026-01-01', '2028-12-31', own('gregorian', 3, 21))).toEqual(['2026-03-21', '2027-03-21', '2028-03-21']);
  // Nowruz falls on 20 March in 2028.
  expect(daysOf('2026-01-01', '2028-12-31', own('shamsi', 1, 1))).toEqual(['2026-03-21', '2027-03-21', '2028-03-20']);
});

it('moves leap days to the end of the month in shorter years', () => {
  expect(daysOf('2027-01-01', '2028-12-31', own('gregorian', 2, 29))).toEqual(['2027-02-28', '2028-02-29']);
  expect(daysOf('2025-03-01', '2026-03-31', own('shamsi', 12, 30))).toEqual(['2025-03-20', '2026-03-20']);
});

it('knows the ready-made days, including the one that moves', () => {
  expect(namesOn('2026-12-21')).toEqual(['Yalda Night']);
  expect(namesOn('2026-12-25')).toEqual(['Christmas']);
  expect(namesOn('2025-03-18')).toContain('Chaharshanbe Suri');
  expect(namesOn('2026-03-17')).toContain('Chaharshanbe Suri');
  expect(namesOn('2026-03-10')).not.toContain('Chaharshanbe Suri');
});

it.each(['shamsi', 'gregorian'] as const)('has only real dates in the %s set', (id) => {
  for (const { month, day } of readyMade[id]) expect(day).toBeLessThanOrEqual(calendarSystems[id].daysInMonth(id === 'shamsi' ? 1404 : 2026, month));
});
