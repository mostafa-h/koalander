import type { CalendarEvent, DayKey, EventDraft } from '@/types/event';
import { shiftDay, startOfDayMs } from '@/utils/days';

import type { SqlDriver, SqlValue } from '../driver';

export interface EventRepository {
  /** Events touching any day from `from` to `to`, both inclusive, in agenda order. */
  listInRange(from: DayKey, to: DayKey): Promise<CalendarEvent[]>;
  listAll(): Promise<CalendarEvent[]>;
  /** Case-insensitive match on title or description; every word must appear. */
  search(text: string, limit?: number): Promise<CalendarEvent[]>;
  get(id: string): Promise<CalendarEvent | null>;
  create(draft: EventDraft): Promise<CalendarEvent>;
  update(id: string, draft: EventDraft): Promise<void>;
  /** Hides the event but keeps it, so it can be restored. */
  remove(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  /** Permanently deletes events removed before the given time. */
  purgeRemoved(before: number): Promise<void>;
}

interface EventRow {
  id: string;
  title: string;
  description: string;
  is_all_day: number;
  start_at: number | null;
  end_at: number | null;
  start_date: string | null;
  end_date: string | null;
  time_zone: string;
  category_id: string | null;
  created_at: number;
  updated_at: number;
}

export function rowToEvent(row: EventRow): CalendarEvent {
  const base = {
    id: row.id,
    title: row.title,
    description: row.description,
    categoryId: row.category_id,
    timeZone: row.time_zone,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  // The table's CHECK constraint guarantees the matching pair is present.
  return row.is_all_day
    ? { ...base, isAllDay: true, startDate: row.start_date as string, endDate: row.end_date as string }
    : { ...base, isAllDay: false, startAt: row.start_at as number, endAt: row.end_at as number };
}

export function draftValues(draft: EventDraft): SqlValue[] {
  return [
    draft.title,
    draft.description,
    draft.isAllDay ? 1 : 0,
    draft.isAllDay ? null : draft.startAt,
    draft.isAllDay ? null : draft.endAt,
    draft.isAllDay ? draft.startDate : null,
    draft.isAllDay ? draft.endDate : null,
    draft.timeZone,
    draft.categoryId,
  ];
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

// Arabic and Persian keyboards type two letters differently, and the invisible joiner is often left out.
const LETTERS = [['ي', 'ی'], ['ك', 'ک'], ['\u200c', '']] as const;
const unifyLetters = (text: string) => LETTERS.reduce((result, [from, to]) => result.replaceAll(from, to), text);
const searchable = (column: string) => LETTERS.reduce((sql, [from, to]) => `REPLACE(${sql}, '${from}', '${to}')`, column);

export function createEventRepository(
  driver: SqlDriver,
  newId: () => string,
  now: () => number = Date.now,
): EventRepository {
  const toEvents = (rows: EventRow[]) => rows.map(rowToEvent);

  return {
    async listInRange(from, to) {
      const rangeStart = startOfDayMs(from);
      const rangeEnd = startOfDayMs(shiftDay(to, 1));
      return toEvents(
        await driver.all<EventRow>(
          `SELECT * FROM events WHERE deleted_at IS NULL AND is_all_day = 1 AND start_date <= ? AND end_date >= ?
           UNION ALL
           SELECT * FROM events WHERE deleted_at IS NULL AND is_all_day = 0 AND start_at < ?
             AND (end_at > ? OR start_at >= ?)
           ORDER BY is_all_day DESC, start_date, start_at, end_at, title`,
          [to, from, rangeEnd, rangeStart, rangeStart],
        ),
      );
    },

    async listAll() {
      return toEvents(await driver.all<EventRow>('SELECT * FROM events WHERE deleted_at IS NULL ORDER BY created_at, id'));
    },

    async search(text, limit = 100) {
      const words = unifyLetters(text).trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return [];
      const where = words
        .map((word) => {
          // Unifying letters doubles the time, so other scripts go without.
          const column = /[\u0600-\u06ff]/.test(word) ? searchable : String;
          return `(${column('title')} LIKE ? ESCAPE '\\' OR ${column('description')} LIKE ? ESCAPE '\\')`;
        })
        .join(' AND ');
      const params = words.flatMap((word) => [`%${escapeLike(word)}%`, `%${escapeLike(word)}%`]);
      return toEvents(
        await driver.all<EventRow>(
          `SELECT * FROM events WHERE deleted_at IS NULL AND ${where}
           ORDER BY COALESCE(start_at, unixepoch(start_date) * 1000) DESC LIMIT ?`,
          [...params, limit],
        ),
      );
    },

    async get(id) {
      const row = await driver.first<EventRow>('SELECT * FROM events WHERE id = ? AND deleted_at IS NULL', [id]);
      return row ? rowToEvent(row) : null;
    },

    async create(draft) {
      const id = newId();
      const time = now();
      await driver.run(
        `INSERT INTO events (title, description, is_all_day, start_at, end_at, start_date, end_date, time_zone,
           category_id, id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...draftValues(draft), id, time, time],
      );
      return { ...draft, id, createdAt: time, updatedAt: time };
    },

    async update(id, draft) {
      await driver.run(
        `UPDATE events SET title = ?, description = ?, is_all_day = ?, start_at = ?, end_at = ?, start_date = ?,
           end_date = ?, time_zone = ?, category_id = ?, updated_at = ? WHERE id = ?`,
        [...draftValues(draft), now(), id],
      );
    },

    async remove(id) {
      const time = now();
      await driver.run('UPDATE events SET deleted_at = ?, updated_at = ? WHERE id = ?', [time, time, id]);
    },

    async restore(id) {
      await driver.run('UPDATE events SET deleted_at = NULL, updated_at = ? WHERE id = ?', [now(), id]);
    },

    async purgeRemoved(before) {
      await driver.run('DELETE FROM events WHERE deleted_at IS NOT NULL AND deleted_at < ?', [before]);
    },
  };
}
