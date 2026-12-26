import { translateStarter } from '@/features/categories/starterNames';
import { formatMinutes, parseTime } from '@/utils/time';

import { english, persian, toLatinDigits } from './language';

const texts = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return [(value as (a: string, b: boolean) => string)('۵', false)];
  return Object.values(value as object).flatMap(texts);
};

describe('Persian', () => {
  it('has no untranslated words or Latin digits', () => {
    const foreign = (words: unknown, allowed: RegExp) => texts(words).filter((text) => /[A-Za-z0-9]/.test(text.replace(allowed, '')));
    const { fileGuide, ...others } = persian.t;
    expect(foreign(others, /Koalander|https:\/\//g)).toEqual([]);
    // What is typed into the file has to be shown as it is typed.
    expect(foreign(fileGuide, /Koalander|JSON|\.json|Notepad|Word|"(koalander-occasions|gregorian|shamsi)"|مقدار true|همیشه 1|05 و نه 5/g)).toEqual([]);
  });

  it('uses the letters of the Persian keyboard, not the Arabic one', () => {
    expect(texts(persian).filter((text) => /[يك٠-٩]/.test(text))).toEqual([]);
  });

  it('names months and weekdays as the platform does', () => {
    const name = (options: Intl.DateTimeFormatOptions, calendar: string, date: Date) => new Intl.DateTimeFormat(`fa-u-ca-${calendar}`, options).format(date);
    expect(persian.months.gregorian).toEqual(Array.from({ length: 12 }, (_, m) => name({ month: 'long' }, 'gregory', new Date(2026, m, 15)).replace('ٔ', '')));
    expect(persian.months.shamsi).toEqual(Array.from({ length: 12 }, (_, m) => name({ month: 'long' }, 'persian', new Date(2026, m + 3, 10))));
    expect(persian.weekdays).toEqual(Array.from({ length: 7 }, (_, d) => name({ weekday: 'long' }, 'gregory', new Date(2026, 1, d + 1))));
  });

  it('writes times and reads them back', () => {
    expect(formatMinutes(870, true, persian)).toBe('۱۴:۳۰');
    expect(formatMinutes(870, false, persian)).toBe('۲:۳۰ ب.ظ');
    for (const language of [english, persian]) {
      for (let minutes = 0; minutes < 1440; minutes += 7) {
        expect(parseTime(formatMinutes(minutes, true, language))).toBe(minutes);
        expect(parseTime(formatMinutes(minutes, false, language))).toBe(minutes);
      }
    }
    expect(parseTime('۹ ب.ظ')).toBe(1260);
    expect(toLatinDigits('۱۲٣')).toBe('123');
  });
});

it('translates starter categories until they are renamed', () => {
  const category = { id: 'starter-work', name: 'Work', color: 'slate', sortOrder: 0, createdAt: 0, updatedAt: 0 } as const;
  expect(translateStarter(category, persian).name).toBe('کار');
  expect(translateStarter({ ...category, name: 'کار' }, english).name).toBe('Work');
  expect(translateStarter({ ...category, name: 'Studio' }, persian).name).toBe('Studio');
  expect(translateStarter({ ...category, id: 'other' }, persian).name).toBe('Work');
});
