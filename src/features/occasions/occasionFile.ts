import { z } from 'zod';

import type { CalendarId, LanguageId } from '@/types/settings';
import { calendarSystems } from '@/utils/calendarSystem';

/** The file format is described for other developers in docs/occasions-format.md. */
export const OCCASION_FORMAT = 'koalander-occasions';
const MAX_TEXT = 2_000_000;
const MAX_ENTRIES = 5000;
const DEFAULT_UPDATE_HOURS = 24;
/** Also catches a Shamsi year written as a Gregorian one. */
const YEARS: Record<CalendarId, [number, number]> = { gregorian: [1600, 3000], shamsi: [1000, 2000] };
/** Leap days count: they are possible yearly dates. */
const LONGEST: Record<CalendarId, readonly number[]> = {
  gregorian: [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  shamsi: [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30],
};

const text = z.string().trim().min(1).max(200);
const localName = z.union([text, z.record(z.string(), text).refine((names) => Object.keys(names).length > 0)]);
const calendarId = z.enum(['gregorian', 'shamsi']);
const entrySchema = z.object({ name: localName, date: z.string(), calendar: calendarId.optional(), holiday: z.boolean().optional() });
const headSchema = z.object({
  format: z.literal(OCCASION_FORMAT),
  version: z.literal(1),
  name: localName,
  calendar: calendarId.default('gregorian'),
  updateEveryHours: z.number().int().min(1).max(720).default(DEFAULT_UPDATE_HOURS),
  occasions: z.array(z.unknown()).max(MAX_ENTRIES),
});

/** One text for every language, or one per language code. */
export type LocalName = z.infer<typeof localName>;

export interface FileOccasion {
  name: LocalName;
  calendar: CalendarId;
  /** Null when it returns every year. */
  year: number | null;
  month: number;
  day: number;
  isHoliday: boolean;
}

export interface OccasionFile {
  name: LocalName;
  updateEveryHours: number;
  occasions: FileOccasion[];
}

export class OccasionFileError extends Error {
  /** `entry` is the number of the first unusable occasion, from 1. Null when the file as a whole is wrong. */
  constructor(readonly entry: number | null) {
    super(entry === null ? 'Not an occasions file' : `Occasion ${entry} is not valid`);
  }
}

function readDate(date: string, calendar: CalendarId): Pick<FileOccasion, 'year' | 'month' | 'day'> | null {
  const match = /^(?:(\d{4})-)?(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const year = match[1] === undefined ? null : Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const [first, last] = YEARS[calendar];
  if (month < 1 || month > 12 || day < 1 || (year !== null && (year < first || year > last))) return null;
  const longest = year === null ? (LONGEST[calendar][month - 1] ?? 0) : calendarSystems[calendar].daysInMonth(year, month);
  return day > longest ? null : { year, month, day };
}

/** Throws `OccasionFileError` when anything in the text cannot be used. Unknown fields are ignored. */
export function parseOccasionFile(source: string): OccasionFile {
  if (source.length > MAX_TEXT) throw new OccasionFileError(null);
  let json: unknown;
  try {
    json = JSON.parse(source.replace(/^\uFEFF/, ''));
  } catch {
    throw new OccasionFileError(null);
  }
  const head = headSchema.safeParse(json);
  if (!head.success) throw new OccasionFileError(null);
  const occasions = head.data.occasions.map((value, index) => {
    const entry = entrySchema.safeParse(value);
    const calendar = entry.data?.calendar ?? head.data.calendar;
    const date = entry.data ? readDate(entry.data.date, calendar) : null;
    if (!entry.data || !date) throw new OccasionFileError(index + 1);
    return { name: entry.data.name, calendar, ...date, isHoliday: entry.data.holiday ?? false };
  });
  return { name: head.data.name, updateEveryHours: head.data.updateEveryHours, occasions };
}

/** The name in the wanted language, else in English, else whichever comes first. */
export const nameIn = (name: LocalName, language: LanguageId): string =>
  typeof name === 'string' ? name : (name[language] ?? name.en ?? Object.values(name)[0] ?? '');
