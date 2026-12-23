import type { CalendarEvent } from '@/types/event';

import { english, persian } from '@/i18n/language';
import { gregorian, shamsi } from '@/utils/calendarSystem';

import { clockOnDay, describeWhen, timeOnDay } from './describe';
import { eventFormSchema, eventToValues, moveStart, newEventValues, suggestStart, valuesToDraft } from './eventForm';

const at = (iso: string) => new Date(iso).getTime();
const base = { id: 'x', title: 'T', description: '', categoryId: null, timeZone: 'UTC', createdAt: 0, updatedAt: 0 };
const timed = (start: string, end: string): CalendarEvent => ({ ...base, isAllDay: false, startAt: at(start), endAt: at(end) });

describe('suggestStart', () => {
  const now = at('2026-03-05T14:10');
  it('uses 9:00 on another day and the next half hour today', () => {
    expect(suggestStart('2026-03-06', [], now)).toBe(540);
    expect(suggestStart('2026-03-05', [], now)).toBe(870);
  });
  it('skips busy times', () => {
    expect(suggestStart('2026-03-06', [timed('2026-03-06T09:00', '2026-03-06T10:15')], now)).toBe(630);
  });
  it('stays within the day late at night', () => {
    expect(suggestStart('2026-03-05', [], at('2026-03-05T23:50'))).toBe(1410);
  });
});

describe('form values', () => {
  it('rolls the end into the next day', () => {
    expect(newEventValues('2026-03-05', 1410)).toMatchObject({ endDay: '2026-03-06', endMinutes: 30 });
  });
  it('round-trips an event', () => {
    const event = timed('2026-03-05T22:00', '2026-03-06T01:30');
    expect(valuesToDraft(eventToValues(event), 'UTC')).toMatchObject({ startAt: event.isAllDay ? 0 : event.startAt, endAt: event.isAllDay ? 0 : event.endAt });
  });
  it('keeps the length when the start moves', () => {
    const span = { startDay: '2026-03-05', startMinutes: 540, endDay: '2026-03-05', endMinutes: 630 };
    expect(moveStart(span, '2026-03-07', 1380)).toEqual({ startDay: '2026-03-07', startMinutes: 1380, endDay: '2026-03-08', endMinutes: 30 });
  });
  it('requires a title and an end after the start', () => {
    const values = { ...newEventValues('2026-03-05', 600), title: '  ', endMinutes: 540 };
    const result = eventFormSchema.safeParse(values);
    expect(result.error?.issues.map((i) => i.path[0])).toContain('title');
    expect(eventFormSchema.safeParse({ ...values, title: 'Ok' }).error?.issues.map((i) => i.path[0])).toEqual(['endDay']);
    expect(eventFormSchema.safeParse({ ...values, title: 'Ok', isAllDay: true }).success).toBe(true);
  });
});

describe('descriptions', () => {
  it('describes each day of an overnight event', () => {
    const event = timed('2026-03-05T22:00', '2026-03-07T01:30');
    expect(timeOnDay(event, '2026-03-05', true, english)).toEqual({ start: '22:00', end: null });
    expect(clockOnDay(event, '2026-03-05', true, english)).toEqual({ hour: '22', minute: '00', half: null });
    expect(clockOnDay(event, '2026-03-05', false, english)).toEqual({ hour: '10', minute: '00', half: english.pm });
    expect(clockOnDay(event, '2026-03-06', true, english)).toBeNull();
    expect(timeOnDay(event, '2026-03-06', true, english)).toEqual({ start: 'All day', end: null });
    expect(timeOnDay(event, '2026-03-07', true, english)).toEqual({ start: 'Until', end: '01:30' });
  });
  it('describes an evening that ends at midnight as one day', () => {
    expect(describeWhen(timed('2026-03-05T22:00', '2026-03-06T00:00'), true, gregorian, english)).toEqual(['Thursday, 5 March 2026', '22:00 – 00:00']);
  });
  it('describes an event in Persian', () => {
    expect(describeWhen(timed('2026-12-22T14:30', '2026-12-22T16:00'), true, shamsi, persian)).toEqual(['سه‌شنبه ۱ دی ۱۴۰۵', '۱۴:۳۰ تا ۱۶:۰۰']);
  });
});
