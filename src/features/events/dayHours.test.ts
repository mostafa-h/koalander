import type { CalendarEvent } from '@/types/event';

import { dayHours } from './dayHours';

const DAY = '2026-03-05';
const at = (hour: number, minute = 0, date = 5) => new Date(2026, 2, date, hour, minute).getTime();
const event = (id: string, startAt: number, endAt: number): CalendarEvent => ({ id, isAllDay: false, startAt, endAt, title: id, description: '', categoryId: null, timeZone: 'UTC', createdAt: 0, updatedAt: 0 });
const taken = (events: CalendarEvent[]) => dayHours(events, DAY).filter((run) => run.event).map((run) => [run.event?.id, run.from, run.to]);

it('shows the waking hours of a free day', () => {
  const runs = dayHours([], DAY);
  expect([runs[0]?.from, runs.at(-1)?.to, runs.length]).toEqual([7, 23, 16]);
});

it('joins the hours of an event', () => {
  expect(taken([event('a', at(9), at(10)), event('b', at(13, 30), at(15, 15)), event('c', at(18), at(18))])).toEqual([['a', 9, 10], ['b', 13, 16], ['c', 18, 19]]);
});

it('stretches for early and late events, and cuts those of several days', () => {
  expect(taken([event('early', at(22, 0, 4), at(1, 30)), event('late', at(22), at(3, 0, 6))])).toEqual([['early', 0, 2], ['late', 22, 24]]);
  expect(taken([event('over', at(22, 0, 4), at(0))])).toEqual([['over', 0, 1]]);
});

it('gives a shared hour to the first event', () => {
  expect(taken([event('a', at(9), at(11)), event('b', at(10), at(12))])).toEqual([['a', 9, 11], ['b', 11, 12]]);
});

it('leaves all-day events out', () => {
  expect(taken([{ ...event('x', 0, 0), isAllDay: true, startDate: DAY, endDate: DAY } as CalendarEvent])).toEqual([]);
});
