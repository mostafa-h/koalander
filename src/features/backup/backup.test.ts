import { createBackupRepository } from '@/database/repositories/backupRepository';
import { createCategoryRepository } from '@/database/repositories/categoryRepository';
import { createEventRepository } from '@/database/repositories/eventRepository';
import { createOccasionRepository } from '@/database/repositories/occasionRepository';
import { createOccasionSourceRepository } from '@/database/repositories/occasionSourceRepository';
import { createSettingsRepository } from '@/database/repositories/settingsRepository';
import { openMigratedTestDriver } from '@/database/testDriver';
import type { EventDraft } from '@/types/event';

import { BackupFormatError, parseBackup, serializeBackup } from './backupFormat';

const draft: EventDraft = { title: 'Trip', description: '', categoryId: 'c1', timeZone: 'UTC', isAllDay: true, startDate: '2026-03-01', endDate: '2026-03-02' };

async function device() {
  const driver = await openMigratedTestDriver();
  let clock = 0;
  let id = 0;
  const now = () => ++clock;
  return {
    events: createEventRepository(driver, () => `e${++id}`, now),
    categories: createCategoryRepository(driver, () => 'c1', now),
    occasions: createOccasionRepository(driver, () => `o${++id}`, now),
    occasionSources: createOccasionSourceRepository(driver, () => `s${++id}`, now),
    settings: createSettingsRepository(driver),
    backup: createBackupRepository(driver),
  };
}

it('moves everything to a fresh device, and importing twice changes nothing', async () => {
  const a = await device();
  await a.categories.create({ name: 'Travel', color: 'plum' });
  await a.events.create(draft);
  await a.occasions.create({ name: 'Birthday', calendar: 'shamsi', month: 12, day: 30 });
  await a.occasionSources.add('https://example.org/days.json', { name: { en: 'Days', fa: 'روزها' }, updateEveryHours: 24, occasions: [{ name: 'Eclipse', calendar: 'gregorian', year: 2027, month: 8, day: 2, isHoliday: false }] });
  const text = serializeBackup({ categories: await a.categories.list(), events: await a.events.listAll(), occasions: await a.occasions.list(), occasionSources: await a.occasionSources.list() }, new Date(0));
  const b = await device();
  expect(await b.backup.merge(parseBackup(text))).toBe(3);
  expect(await b.occasionSources.list()).toEqual(await a.occasionSources.list());
  expect(await b.occasions.list()).toEqual(await a.occasions.list());
  expect(await b.events.listAll()).toEqual(await a.events.listAll());
  expect(await b.categories.list()).toEqual(await a.categories.list());
  expect(await b.backup.merge(parseBackup(text))).toBe(0);
});

it('keeps newer edits but brings back deleted events', async () => {
  const a = await device();
  await a.categories.create({ name: 'Travel', color: 'plum' });
  const kept = await a.events.create(draft);
  const lost = await a.events.create(draft);
  const saved = { categories: await a.categories.list(), events: await a.events.listAll(), occasions: [], occasionSources: [] };
  await a.events.update(kept.id, { ...draft, title: 'Edited' });
  await a.events.remove(lost.id);
  expect(await a.backup.merge(saved)).toBe(1);
  expect((await a.events.listAll()).map((e) => e.title).sort()).toEqual(['Edited', 'Trip']);
});

it('drops links to categories that no longer exist', async () => {
  const a = await device();
  await a.backup.merge({ categories: [], occasions: [], occasionSources: [], events: [{ ...draft, id: 'z', createdAt: 1, updatedAt: 1 }] });
  expect((await a.events.get('z'))?.categoryId).toBeNull();
});

it.each(['nonsense', '{}', '{"format":"koalander-backup","version":1,"exportedAt":"","categories":[],"events":[{"id":"a"}]}'])('rejects %s', (text) => {
  expect(() => parseBackup(text)).toThrow(BackupFormatError);
});

it('keeps events when their category is deleted', async () => {
  const a = await device();
  await a.categories.create({ name: 'Travel', color: 'plum' });
  await a.events.create(draft);
  await a.categories.remove('c1');
  expect(await a.events.listAll()).toMatchObject([{ categoryId: null }]);
});

it('stores settings and ignores unknown values', async () => {
  const a = await device();
  expect(await a.settings.load()).toEqual({ theme: 'system', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockFont: null, clockSize: 'largest', clockSurface: 'clear', clockBackground: null, clockColor: '#FAF9E0', clockDotColor: '#95C13D', dayFont: null, daySize: 'medium', daySurface: 'solid', dayBackground: null, dayText: null, dayRing: null, dayToEdge: false, daySwipes: false, popSound: true, sound: 'pop', agendaStyle: 'times', dayPlace: 'bubble', alwaysShowDay: false, dayShape: 'circle', dayFill: 'solid', dayGap: null, clockStyle: 'stacked', clockCalendar: null, dayCalendar: null, clockLanguage: null, dayLanguage: null, dayStyle: 'dial', dayPlans: false, scheme: 'orange', ownSchemes: [], appIcon: 'orange', onClose: 'ask' });
  await a.settings.save({ theme: 'dark', weekStart: 6, calendar: 'shamsi', language: 'fa', iranianOccasions: true, internationalOccasions: false, clockFont: 'bitcount', clockSize: 'small', clockSurface: 'frost', clockBackground: '#1A1A1A', clockColor: '#112233', clockDotColor: '#95C13D', dayFont: 'koalander', daySize: 'large', daySurface: 'glass', dayBackground: '#FFFFFF', dayText: null, dayRing: '#F4653B', dayToEdge: true, daySwipes: true, popSound: false, sound: 'soap', agendaStyle: 'hours', dayPlace: 'layer', alwaysShowDay: true, dayShape: 'square', dayFill: 'two', dayGap: 0, clockStyle: 'orbit', clockCalendar: 'gregorian', dayCalendar: 'shamsi', clockLanguage: 'en', dayLanguage: 'fa', dayStyle: 'duo', dayPlans: true, scheme: 'own-1', ownSchemes: [{ id: 'own-1', paper: '#FFFFFF', accent: '#2450FF' }], appIcon: 'cobalt', onClose: 'quit' });
  expect(await a.settings.load()).toEqual({ theme: 'dark', weekStart: 6, calendar: 'shamsi', language: 'fa', iranianOccasions: true, internationalOccasions: false, clockFont: 'bitcount', clockSize: 'small', clockSurface: 'frost', clockBackground: '#1A1A1A', clockColor: '#112233', clockDotColor: '#95C13D', dayFont: 'koalander', daySize: 'large', daySurface: 'glass', dayBackground: '#FFFFFF', dayText: null, dayRing: '#F4653B', dayToEdge: true, daySwipes: true, popSound: false, sound: 'soap', agendaStyle: 'hours', dayPlace: 'layer', alwaysShowDay: true, dayShape: 'square', dayFill: 'two', dayGap: 0, clockStyle: 'orbit', clockCalendar: 'gregorian', dayCalendar: 'shamsi', clockLanguage: 'en', dayLanguage: 'fa', dayStyle: 'duo', dayPlans: true, scheme: 'own-1', ownSchemes: [{ id: 'own-1', paper: '#FFFFFF', accent: '#2450FF' }], appIcon: 'cobalt', onClose: 'quit' });
  await a.settings.save({ theme: 'light', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockFont: null, clockSize: 'largest', clockSurface: 'clear', clockBackground: null, clockColor: '#FAF9E0', clockDotColor: '#95C13D', dayFont: null, daySize: 'medium', daySurface: 'solid', dayBackground: null, dayText: null, dayRing: null, dayToEdge: false, daySwipes: false, popSound: true, sound: 'pop', agendaStyle: 'times', dayPlace: 'bubble', alwaysShowDay: false, dayShape: 'circle', dayFill: 'solid', dayGap: null, clockStyle: 'stacked', clockCalendar: null, dayCalendar: null, clockLanguage: null, dayLanguage: null, dayStyle: 'dial', dayPlans: false, scheme: 'orange', ownSchemes: [], appIcon: 'orange', onClose: 'ask' });
  expect(await a.settings.load()).toEqual({ theme: 'light', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockFont: null, clockSize: 'largest', clockSurface: 'clear', clockBackground: null, clockColor: '#FAF9E0', clockDotColor: '#95C13D', dayFont: null, daySize: 'medium', daySurface: 'solid', dayBackground: null, dayText: null, dayRing: null, dayToEdge: false, daySwipes: false, popSound: true, sound: 'pop', agendaStyle: 'times', dayPlace: 'bubble', alwaysShowDay: false, dayShape: 'circle', dayFill: 'solid', dayGap: null, clockStyle: 'stacked', clockCalendar: null, dayCalendar: null, clockLanguage: null, dayLanguage: null, dayStyle: 'dial', dayPlans: false, scheme: 'orange', ownSchemes: [], appIcon: 'orange', onClose: 'ask' });
});

it('writes only the settings that changed, and again after a failure', async () => {
  const driver = await openMigratedTestDriver();
  const writes: (string | number | null)[][] = [];
  let isBroken = false;
  const settings = createSettingsRepository({
    ...driver,
    run: async (sql, params = []) => {
      if (isBroken) throw new Error('disk full');
      writes.push(params);
      await driver.run(sql, params);
    },
  });
  const start = await settings.load();
  await settings.save(start);
  writes.length = 0;
  // Quick taps do not wait for each other.
  await Promise.all([settings.save({ ...start, daySize: 'small' }), settings.save({ ...start, daySize: 'large' }), settings.save({ ...start, daySize: 'large' })]);
  expect(writes).toEqual([['daySize', 'small'], ['daySize', 'large']]);
  isBroken = true;
  await expect(settings.save({ ...start, daySize: 'medium' })).rejects.toThrow('disk full');
  isBroken = false;
  await settings.save({ ...start, daySize: 'medium', theme: 'dark' });
  expect(await settings.load()).toEqual({ ...start, daySize: 'medium', theme: 'dark' });
});

it('reads backups made before occasions existed', () => {
  expect(parseBackup('{"format":"koalander-backup","version":1,"exportedAt":"","categories":[],"events":[]}').occasions).toEqual([]);
});
