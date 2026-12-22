import fs from 'fs';

import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import { languages } from '@/i18n/language';

import { isDue, readAddress } from './fetchOccasions';
import { nameIn, OccasionFileError, parseOccasionFile } from './occasionFile';
import { indexOccasions, occasionsByDay } from './occasionsByDay';

const list = (occasions: unknown[], head = {}) => JSON.stringify({ format: 'koalander-occasions', version: 1, name: 'Test', ...head, occasions });
const source = (text: string): OccasionSource => ({ id: 's', url: null, content: parseOccasionFile(text), isShown: true, createdAt: 0, syncedAt: 0, failedAt: null });
const problemIn = (text: string) => {
  try {
    parseOccasionFile(text);
  } catch (error) {
    return error instanceof OccasionFileError ? error.entry : 'other';
  }
  return 'none';
};

it('reads the documented examples', () => {
  expect(parseOccasionFile(fs.readFileSync('docs/occasions-example.json', 'utf8')).occasions).toHaveLength(3);
  const inGuide = /```json\n([\s\S]*?)```/.exec(fs.readFileSync('docs/occasions-format.md', 'utf8'))?.[1] ?? '';
  expect(parseOccasionFile(inGuide).occasions[0]).toEqual({ name: { en: 'Nowruz', fa: 'نوروز' }, calendar: 'shamsi', year: null, month: 1, day: 1, isHoliday: true });
});

it('puts yearly and single dates of both calendars on the right days', () => {
  const imported = [source(list([{ name: 'A', date: '01-01' }, { name: 'B', date: '1405-10-01' }, { name: 'C', date: '2026-12-22', calendar: 'gregorian' }], { calendar: 'shamsi' }))];
  const days = occasionsByDay('2026-01-01', '2027-12-31', indexOccasions({ own: [], imported, sets: { shamsi: false, gregorian: false }, language: languages.en }));
  expect([...days.keys()]).toEqual(['2026-03-21', '2026-12-22', '2027-03-21']);
  expect(days.get('2026-12-22')?.map((o) => o.name).sort()).toEqual(['B', 'C']);
});

it('shows a day named by several lists once', () => {
  const imported = [source(list([{ name: 'Christmas', date: '12-25', holiday: true }]))];
  const days = occasionsByDay('2026-12-25', '2026-12-25', indexOccasions({ own: [], imported, sets: { shamsi: false, gregorian: true }, language: languages.en }));
  expect(days.get('2026-12-25')).toMatchObject([{ name: 'Christmas', isHoliday: true }]);
});

it.each(['', '[]', '{}', '{"format":"koalander-backup","version":1}', list([], { version: 2 })])('refuses other files: %s', (text) => {
  expect(problemIn(text)).toBeNull();
});

it.each(['2-3', '02-30', '13-01', '2027-02-29', '1405-01-01', '۰۱-۰۱'])('names the occasion with the wrong date %s', (date) => {
  expect(problemIn(list([{ name: 'Fine', date: '02-29' }, { name: 'Wrong', date }]))).toBe(2);
});

it('chooses names by language', () => {
  expect(nameIn({ en: 'Day', fa: 'روز' }, 'fa')).toBe('روز');
  expect(nameIn({ de: 'Tag', en: 'Day' }, 'fa')).toBe('Day');
  expect(nameIn({ de: 'Tag' }, 'en')).toBe('Tag');
});

it('accepts only secure addresses, except on this device', () => {
  expect(readAddress(' example.org/days.json ')).toBe('https://example.org/days.json');
  expect(readAddress('http://localhost:3000/a')).toBe('http://localhost:3000/a');
  for (const wrong of ['', 'http://example.org', 'file:///etc/passwd', 'javascript:alert(1)', 'https://me:secret@example.org', 'hello']) expect(readAddress(wrong)).toBeNull();
});

it('asks services again at their own pace, and waits after a failure', () => {
  const hour = 3_600_000;
  const service = { ...source(list([], { updateEveryHours: 2 })), url: 'https://example.org' };
  expect(isDue(service, hour)).toBe(false);
  expect(isDue(service, 2 * hour)).toBe(true);
  expect(isDue({ ...service, failedAt: 2 * hour }, 2.5 * hour)).toBe(false);
  expect(isDue({ ...service, failedAt: 2 * hour }, 3 * hour)).toBe(true);
  expect(isDue({ ...service, url: null }, 99 * hour)).toBe(false);
});
