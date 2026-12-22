import type { EventDraft } from '@/types/event';

import { migrate } from './migrations';
import { createEventRepository } from './repositories/eventRepository';
import { openMigratedTestDriver, openTestDriver } from './testDriver';

const at = (iso: string) => new Date(iso).getTime();
const timed = (title: string, start: string, end: string, extra: Partial<EventDraft> = {}): EventDraft =>
  ({ title, description: '', categoryId: null, timeZone: 'UTC', isAllDay: false, startAt: at(start), endAt: at(end), ...extra }) as EventDraft;
const allDay = (title: string, startDate: string, endDate: string): EventDraft => ({
  title, description: '', categoryId: null, timeZone: 'UTC', isAllDay: true, startDate, endDate,
});

async function setup() {
  const driver = await openMigratedTestDriver();
  let id = 0;
  let clock = 1000;
  return { driver, events: createEventRepository(driver, () => `e${++id}`, () => ++clock) };
}

describe('migrations', () => {
  it('can run repeatedly without changing data', async () => {
    const { driver, events } = await setup();
    await events.create(allDay('Trip', '2026-03-01', '2026-03-02'));
    await migrate(driver);
    expect(await events.listAll()).toHaveLength(1);
    expect(await driver.all('SELECT * FROM categories')).toHaveLength(4);
  });

  it('rolls back a failed migration completely', async () => {
    const driver = openTestDriver();
    const broken = { version: 1, up: async (tx: typeof driver) => { await tx.exec('CREATE TABLE a(x)'); throw new Error('boom'); } };
    await expect(migrate(driver, [broken])).rejects.toThrow('boom');
    expect(await driver.all("SELECT name FROM sqlite_master WHERE type = 'table'")).toEqual([]);
    expect(await driver.first('PRAGMA user_version')).toEqual({ user_version: 0 });
  });

  it('refuses a database from a newer app', async () => {
    const { driver } = await setup();
    await driver.exec('PRAGMA user_version = 99');
    await expect(migrate(driver)).rejects.toThrow('newer version');
  });
});

describe('driver', () => {
  it('keeps outside queries out of a running transaction', async () => {
    const { driver } = await setup();
    const order: string[] = [];
    const tx = driver.transaction(async (inner) => {
      await inner.run("INSERT INTO settings VALUES ('a', '1')");
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push('tx');
      throw new Error('undo');
    });
    const outside = driver.run("INSERT INTO settings VALUES ('b', '2')").then(() => order.push('outside'));
    await expect(tx).rejects.toThrow('undo');
    await outside;
    expect(order).toEqual(['tx', 'outside']);
    expect(await driver.all('SELECT key FROM settings')).toEqual([{ key: 'b' }]);
  });
});

describe('events', () => {
  it('round-trips timed and all-day events', async () => {
    const { events } = await setup();
    const a = await events.create(timed('Lunch', '2026-03-05T12:00', '2026-03-05T13:00', { categoryId: 'starter-work', description: 'Soup' }));
    const b = await events.create(allDay('Trip', '2026-03-01', '2026-03-04'));
    expect(await events.get(a.id)).toEqual(a);
    expect(await events.get(b.id)).toEqual(b);
  });

  it('lists only events touching the range, all-day first', async () => {
    const { events } = await setup();
    await events.create(timed('late', '2026-03-05T18:00', '2026-03-05T19:00'));
    await events.create(timed('early', '2026-03-05T08:00', '2026-03-05T09:00'));
    await events.create(timed('overnight', '2026-03-04T22:00', '2026-03-05T02:00'));
    await events.create(timed('ends at midnight', '2026-03-04T22:00', '2026-03-05T00:00'));
    await events.create(timed('next midnight', '2026-03-06T00:00', '2026-03-06T01:00'));
    await events.create(timed('instant', '2026-03-05T00:00', '2026-03-05T00:00'));
    await events.create(allDay('trip', '2026-03-01', '2026-03-05'));
    await events.create(allDay('tomorrow', '2026-03-06', '2026-03-06'));
    const titles = (await events.listInRange('2026-03-05', '2026-03-05')).map((e) => e.title);
    expect(titles).toEqual(['trip', 'overnight', 'instant', 'early', 'late']);
  });

  it('switches an event between timed and all-day', async () => {
    const { events } = await setup();
    const { id } = await events.create(timed('x', '2026-03-05T18:00', '2026-03-05T19:00'));
    await events.update(id, allDay('y', '2026-03-07', '2026-03-08'));
    expect(await events.get(id)).toMatchObject({ title: 'y', isAllDay: true, startDate: '2026-03-07' });
  });

  it('rejects an end before the start', async () => {
    const { events } = await setup();
    await expect(events.create(timed('bad', '2026-03-05T18:00', '2026-03-05T17:00'))).rejects.toThrow();
  });

  it('removes, restores and purges', async () => {
    const { driver, events } = await setup();
    const { id } = await events.create(allDay('x', '2026-03-05', '2026-03-05'));
    await events.remove(id);
    expect(await events.listInRange('2026-03-05', '2026-03-05')).toEqual([]);
    expect(await events.search('x')).toEqual([]);
    await events.restore(id);
    expect(await events.listAll()).toHaveLength(1);
    await events.purgeRemoved(Number.MAX_SAFE_INTEGER);
    expect(await events.listAll()).toHaveLength(1);
    await events.remove(id);
    await events.purgeRemoved(Number.MAX_SAFE_INTEGER);
    expect(await driver.all('SELECT * FROM events')).toEqual([]);
  });

  it('finds Persian text typed on an Arabic keyboard or without the joiner', async () => {
    const { events } = await setup();
    await events.create(allDay('می‌روم کتابخانه', '2026-03-05', '2026-03-05'));
    for (const text of ['ميروم', 'كتاب', 'می‌روم']) expect(await events.search(text)).toHaveLength(1);
  });

  it('searches every word, and treats % and _ literally', async () => {
    const { events } = await setup();
    await events.create({ ...allDay('Coffee with Sam', '2026-03-05', '2026-03-05'), description: 'at the harbour' });
    await events.create(allDay('100% done', '2026-03-06', '2026-03-06'));
    const find = async (text: string) => (await events.search(text)).map((e) => e.title);
    expect(await find('HARBOUR coffee')).toEqual(['Coffee with Sam']);
    expect(await find('coffee tea')).toEqual([]);
    expect(await find('%')).toEqual(['100% done']);
    expect(await find('_')).toEqual([]);
    expect(await find('  ')).toEqual([]);
  });
});
