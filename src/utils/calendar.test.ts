import type { CalendarEvent } from '@/types/event';

import { eventSpan, groupByDay, monthFromIndex, monthGrid, monthIndexOf, shiftMonth, weekFromIndex, weekIndexOf } from './calendar';
import { english } from '@/i18n/language';

import { formatDay, formatMonth, gregorian, shamsi } from './calendarSystem';
import { fromDayKey, shiftDay } from './days';
import { atMinutes, formatMinutes, parseTime } from './time';

const base = { title: '', description: '', categoryId: null, timeZone: 'UTC', createdAt: 0, updatedAt: 0 };
const timed = (id: string, start: string, end: string): CalendarEvent => ({ ...base, id, isAllDay: false, startAt: new Date(start).getTime(), endAt: new Date(end).getTime() });

describe('monthGrid', () => {
  it('starts on the chosen weekday and covers the month', () => {
    const monday = monthGrid('2026-03-01', 1, gregorian);
    expect(monday).toHaveLength(42);
    expect(monday[0]).toBe('2026-02-23');
    expect(monthGrid('2026-03-15', 0, gregorian)[0]).toBe('2026-03-01');
    expect(monthGrid('2026-03-01', 6, gregorian)[0]).toBe('2026-02-28');
  });

  it('has no repeated or missing day in any month of a leap year, including clock changes', () => {
    for (let month = 0; month < 12; month++) {
      const grid = monthGrid(shiftMonth('2028-01-01', month, gregorian), 1, gregorian);
      expect(new Set(grid).size).toBe(42);
      grid.slice(1).forEach((day, i) => expect(Math.round((fromDayKey(day).getTime() - fromDayKey(grid[i]!).getTime()) / 36e5 / 24)).toBe(1));
    }
  });
});

it('numbers months and weeks consistently, before and after 2000', () => {
  for (const day of ['1987-06-14', '1999-12-31', '2000-01-01', '2026-03-29', '2026-11-01', '2100-02-28']) {
    expect(monthFromIndex(monthIndexOf(day, gregorian), gregorian)).toBe(`${day.slice(0, 7)}-01`);
    for (const start of [0, 1, 6] as const) {
      const week = weekFromIndex(weekIndexOf(day, start), start);
      expect(week).toContain(day);
      expect(fromDayKey(week[0]!).getDay()).toBe(start);
    }
  }
});

it('shifts days and months across awkward boundaries', () => {
  expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29');
  expect(shiftMonth('2026-01-31', 1, gregorian)).toBe('2026-02-28');
  expect(shiftMonth('2026-01-15', -1, gregorian)).toBe('2025-12-15');
});

describe('spans', () => {
  it('does not count a midnight end as another day', () => {
    expect(eventSpan(timed('a', '2026-03-05T22:00', '2026-03-06T00:00'))).toEqual({ first: '2026-03-05', last: '2026-03-05' });
    expect(eventSpan(timed('a', '2026-03-05T22:00', '2026-03-06T00:01')).last).toBe('2026-03-06');
    expect(eventSpan(timed('a', '2026-03-05T00:00', '2026-03-05T00:00')).last).toBe('2026-03-05');
  });

  it('lists multi-day events on each day, clipped to the range', () => {
    const trip: CalendarEvent = { ...base, id: 'trip', isAllDay: true, startDate: '2026-02-20', endDate: '2026-03-02' };
    const days = groupByDay([trip, timed('b', '2026-03-02T09:00', '2026-03-02T10:00')], '2026-03-01', '2026-03-31');
    expect([...days.keys()]).toEqual(['2026-03-01', '2026-03-02']);
    expect(days.get('2026-03-02')?.map((e) => e.id)).toEqual(['trip', 'b']);
  });
});

describe('time', () => {
  it.each([
    ['9', 540], ['930', 570], ['9:30', 570], ['9.30pm', 1290], ['12am', 0], ['12 PM', 720], ['21:15', 1275], ['00:00', 0],
    ['24:00', null], ['9:75', null], ['13pm', null], ['0am', null], ['noon', null], ['', null],
  ])('reads %p as %p', (text, minutes) => expect(parseTime(text)).toBe(minutes));

  it('formats both clocks', () => {
    expect([0, 720, 1290].map((m) => formatMinutes(m, false, english))).toEqual(['12:00 AM', '12:00 PM', '9:30 PM']);
    expect([0, 1290].map((m) => formatMinutes(m, true, english))).toEqual(['00:00', '21:30']);
  });

  it('keeps the wall-clock time on days when clocks change', () => {
    for (const day of ['2026-03-08', '2026-11-01', '2026-04-05', '2026-10-04']) {
      const date = new Date(atMinutes(day, 15 * 60));
      expect([date.getHours(), date.getMinutes()]).toEqual([15, 0]);
    }
  });
});

describe('shamsi', () => {
  it('agrees with the platform for every day from 1950 to 2090', () => {
    const reference = new Intl.DateTimeFormat('en-u-ca-persian', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
    const wrong: string[] = [];
    for (let time = Date.UTC(1950, 0, 1); time < Date.UTC(2090, 0, 1); time += 864e5) {
      const day = new Date(time).toISOString().slice(0, 10);
      const part = Object.fromEntries(reference.formatToParts(time).map((p) => [p.type, p.value]));
      const mine = shamsi.partsOf(day);
      if (formatDay(day, shamsi, english, { year: true }) !== `${part.day} ${part.month} ${part.year}` || shamsi.toDay(mine.year, mine.month, mine.day) !== day) wrong.push(day);
    }
    expect(wrong).toEqual([]);
  });

  it('starts the year at Nowruz and knows leap years', () => {
    expect(shamsi.toDay(1405, 1, 1)).toBe('2026-03-21');
    expect(shamsi.daysInMonth(1403, 12)).toBe(30);
    expect(shamsi.daysInMonth(1404, 12)).toBe(29);
  });

  it('builds a month grid that covers the month', () => {
    const grid = monthGrid('2026-12-25', 6, shamsi);
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe('2026-12-19');
    expect(grid.filter((day) => monthIndexOf(day, shamsi) === monthIndexOf('2026-12-22', shamsi))).toHaveLength(30);
  });

  it('moves between months, shortening the day when needed', () => {
    const lastOfShahrivar = shamsi.toDay(1404, 6, 31);
    expect(formatDay(shiftMonth(lastOfShahrivar, 1, shamsi), shamsi, english)).toBe('30 Mehr');
    expect(formatDay(shiftMonth(lastOfShahrivar, 6, shamsi), shamsi, english, { year: true })).toBe('29 Esfand 1404');
    expect(formatDay(shiftMonth(shamsi.toDay(1405, 1, 5), -1, shamsi), shamsi, english, { year: true })).toBe('5 Esfand 1404');
    for (let index = 1390 * 12; index < 1420 * 12; index++) expect(monthIndexOf(monthFromIndex(index, shamsi), shamsi)).toBe(index);
  });

  it('writes dates in both calendars', () => {
    expect(formatDay('2026-12-22', shamsi, english, { weekday: 'long', year: true })).toBe('Tuesday, 1 Dey 1405');
    expect(formatDay('2026-12-22', gregorian, english, { weekday: 'short', month: 'short' })).toBe('Tue, 22 Dec');
    expect(formatMonth('2026-12-22', shamsi, english)).toBe('Dey 1405');
  });
});
