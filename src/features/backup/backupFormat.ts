import { z } from 'zod';

import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import type { CalendarEvent, Category } from '@/types/event';
import type { Occasion } from '@/types/occasion';

const FORMAT = 'koalander-backup';
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const base = {
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  categoryId: z.string().nullable(),
  timeZone: z.string(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
};

const eventSchema = z
  .discriminatedUnion('isAllDay', [
    z.object({ ...base, isAllDay: z.literal(false), startAt: z.number().int(), endAt: z.number().int() }),
    z.object({ ...base, isAllDay: z.literal(true), startDate: day, endDate: day }),
  ])
  .refine((e) => (e.isAllDay ? e.endDate >= e.startDate : e.endAt >= e.startAt));

const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.enum(['moss', 'clay', 'ochre', 'slate', 'plum', 'teal', 'rose', 'stone']),
  sortOrder: z.number().int(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});

const occasionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  calendar: z.enum(['gregorian', 'shamsi']),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});

const localName = z.union([z.string(), z.record(z.string(), z.string())]);
const sourceSchema = z.object({
  id: z.string().min(1),
  url: z.string().nullable(),
  content: z.object({
    name: localName,
    updateEveryHours: z.number().int().min(1),
    occasions: z.array(z.object({ name: localName, calendar: z.enum(['gregorian', 'shamsi']), year: z.number().int().nullable(), month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31), isHoliday: z.boolean() })),
  }),
  isShown: z.boolean(),
  createdAt: z.number().int(),
  syncedAt: z.number().int(),
  failedAt: z.number().int().nullable(),
});

const backupSchema = z.object({
  format: z.literal(FORMAT),
  version: z.literal(1),
  exportedAt: z.string(),
  categories: z.array(categorySchema),
  events: z.array(eventSchema),
  // Missing from backups made before occasions existed.
  occasions: z.array(occasionSchema).default([]),
  occasionSources: z.array(sourceSchema).default([]),
});

export interface Backup {
  categories: Category[];
  events: CalendarEvent[];
  occasions: Occasion[];
  occasionSources: OccasionSource[];
}

export const serializeBackup = (backup: Backup, exportedAt: Date): string =>
  JSON.stringify({ format: FORMAT, version: 1, exportedAt: exportedAt.toISOString(), ...backup }, null, 2);

export class BackupFormatError extends Error {
  constructor() {
    super('The text is not a Koalander backup');
  }
}

/** Throws `BackupFormatError` when the text is not a usable backup. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupFormatError();
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) throw new BackupFormatError();
  return { categories: result.data.categories, events: result.data.events, occasions: result.data.occasions, occasionSources: result.data.occasionSources };
}
