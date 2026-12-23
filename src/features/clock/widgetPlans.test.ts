import { english } from '@/i18n/language';
import type { CalendarEvent } from '@/types/event';

import { planRange, plansByDay, plansOf, stillAhead } from './widgetPlans';

const DAY = '2026-03-05';
const at = (hour: number, minute = 0, date = 5) => new Date(2026, 2, date, hour, minute).getTime();
const base = { description: '', categoryId: null, timeZone: 'UTC', createdAt: 0, updatedAt: 0 };
const timed = (title: string, startAt: number, endAt: number): CalendarEvent => ({ ...base, id: title, title, isAllDay: false, startAt, endAt });
const birthday = { key: 'b', name: 'Mina’s birthday', isHoliday: false, isOwn: true };

it('puts occasions first and words the times', () => {
  const plans = plansOf(DAY, [timed('Dentist', at(9, 30), at(10, 30))], [birthday], true, english);
  expect(plans).toEqual([
    { title: 'Mina’s birthday', isOccasion: true, time: '', hour: '', minute: '', half: '', ends: null },
    { title: 'Dentist', isOccasion: false, time: `09:30 ${english.t.dash} 10:30`, hour: '9', minute: '30', half: '', ends: at(10, 30) },
  ]);
  expect(plansOf(DAY, [timed('Dentist', at(21), at(21))], [], false, english)[0]).toMatchObject({ time: '9:00 PM', hour: '9', minute: '00', half: 'PM' });
});

it('gives an event of several days no start and no end in between', () => {
  const trip = timed('Trip', at(22, 0, 4), at(8, 0, 6));
  expect(plansOf(DAY, [trip], [], true, english)[0]).toMatchObject({ time: 'All day', hour: '', ends: null });
  expect(plansOf('2026-03-06', [trip], [], true, english)[0]).toMatchObject({ time: 'Until 08:00', hour: '', ends: at(8, 0, 6) });
});

it('drops what is over, but not what lasts all day', () => {
  const plans = plansOf(DAY, [timed('Early', at(7), at(8)), timed('Late', at(20), at(21))], [birthday], true, english);
  expect(stillAhead(plans, at(12)).map((plan) => plan.title)).toEqual(['Mina’s birthday', 'Late']);
});

it('files the days that have plans', () => {
  const all = plansByDay(new Map([[DAY, [timed('Dentist', at(9), at(10))]]]), new Map([['2026-03-01', [birthday]]]), true, english);
  expect(Object.keys(all)).toEqual(['2026-03-01', DAY]);
  expect(planRange(DAY)).toEqual({ from: '2026-02-02', to: '2026-05-06' });
});
