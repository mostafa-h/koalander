import type { CalendarEvent } from '@/types/event';

import { eventSpan, groupByDay, monthFromIndex, monthGrid, monthIndexOf, shiftMonth, weekFromIndex, weekIndexOf } from './calendar';
import { fromDayKey, shiftDay } from './days';
import { atMinutes, formatMinutes, parseTime } from './time';

const base = { title: '', description: '', categoryId: null, timeZone: 'UTC', createdAt: 0, updatedAt: 0 };
const timed = (id: string, start: string, end: string): CalendarEvent => ({ ...base, id, isAllDay: false, startAt: new Date(start).getTime(), endAt: new Date(end).getTime() });

describe('monthGrid', () => {
  it('starts on the chosen weekday and covers the month', () => {
    const monday = monthGrid('2026-03-01', 1);
    expect(monday).toHaveLength(42);
    expect(monday[0]).toBe('2026-02-23');
    expect(monthGrid('2026-03-15', 0)[0]).toBe('2026-03-01');
    expect(monthGrid('2026-03-01', 6)[0]).toBe('2026-02-28');
  });

  it('has no repeated or missing day in any month of a leap year, including clock changes', () => {
    for (let month = 0; month < 12; month++) {
      const grid = monthGrid(shiftMonth('2028-01-01', month), 1);
      expect(new Set(grid).size).toBe(42);
      grid.slice(1).forEach((day, i) => expect(Math.round((fromDayKey(day).getTime() - fromDayKey(grid[i]!).getTime()) / 36e5 / 24)).toBe(1));
    }
  });
});

it('numbers months and weeks consistently, before and after 2000', () => {
  for (const day of ['1987-06-14', '1999-12-31', '2000-01-01', '2026-03-29', '2026-11-01', '2100-02-28']) {
    expect(monthFromIndex(monthIndexOf(day))).toBe(`${day.slice(0, 7)}-01`);
    for (const start of [0, 1, 6] as const) {
      const week = weekFromIndex(weekIndexOf(day, start), start);
      expect(week).toContain(day);
      expect(fromDayKey(week[0]!).getDay()).toBe(start);
    }
  }
});

it('shifts days and months across awkward boundaries', () => {
  expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29');
  expect(shiftMonth('2026-01-31', 1)).toBe('2026-02-28');
  expect(shiftMonth('2026-01-15', -1)).toBe('2025-12-15');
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
    expect([0, 720, 1290].map((m) => formatMinutes(m, false))).toEqual(['12:00 AM', '12:00 PM', '9:30 PM']);
    expect([0, 1290].map((m) => formatMinutes(m, true))).toEqual(['00:00', '21:30']);
  });

  it('keeps the wall-clock time on days when clocks change', () => {
    for (const day of ['2026-03-08', '2026-11-01', '2026-04-05', '2026-10-04']) {
      const date = new Date(atMinutes(day, 15 * 60));
      expect([date.getHours(), date.getMinutes()]).toEqual([15, 0]);
    }
  });
});
