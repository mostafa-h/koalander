import type { Backup } from '@/features/backup/backupFormat';

import type { SqlDriver } from '../driver';
import { draftValues } from './eventRepository';

export interface BackupRepository {
  /**
   * Adds a backup to the current data; nothing outside it is touched. A stored copy is replaced only
   * when it is older or was deleted. Returns how many events and occasions were added or replaced.
   */
  merge(backup: Backup): Promise<number>;
}

export function createBackupRepository(driver: SqlDriver): BackupRepository {
  return {
    merge(backup) {
      return driver.transaction(async (tx) => {
        for (const c of backup.categories) {
          await tx.run(
            `INSERT INTO categories (id, name, color_key, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET name = excluded.name, color_key = excluded.color_key,
               sort_order = excluded.sort_order, updated_at = excluded.updated_at
             WHERE excluded.updated_at > categories.updated_at`,
            [c.id, c.name, c.color, c.sortOrder, c.createdAt, c.updatedAt],
          );
        }
        const categoryIds = new Set((await tx.all<{ id: string }>('SELECT id FROM categories')).map((row) => row.id));
        const stored = new Map(
          (await tx.all<{ id: string; updated_at: number; deleted_at: number | null }>('SELECT id, updated_at, deleted_at FROM events')).map((row) => [row.id, row]),
        );
        let changed = 0;
        for (const event of backup.events) {
          const existing = stored.get(event.id);
          if (existing && existing.deleted_at === null && existing.updated_at >= event.updatedAt) continue;
          const categoryId = event.categoryId && categoryIds.has(event.categoryId) ? event.categoryId : null;
          await tx.run(
            `INSERT OR REPLACE INTO events (title, description, is_all_day, start_at, end_at, start_date, end_date,
               time_zone, category_id, id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [...draftValues({ ...event, categoryId }), event.id, event.createdAt, event.updatedAt],
          );
          changed += 1;
        }
        for (const o of backup.occasions) {
          const existing = await tx.first<{ updated_at: number }>('SELECT updated_at FROM occasions WHERE id = ?', [o.id]);
          if (existing && existing.updated_at >= o.updatedAt) continue;
          await tx.run('INSERT OR REPLACE INTO occasions (id, name, calendar, month, day, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [o.id, o.name, o.calendar, o.month, o.day, o.createdAt, o.updatedAt]);
          changed += 1;
        }
        for (const s of backup.occasionSources) {
          // A service added on both devices has the same address but not the same id.
          const existing = await tx.first<{ id: string }>('SELECT id FROM occasion_sources WHERE id = ? OR (url IS NOT NULL AND url = ?)', [s.id, s.url]);
          if (existing) continue;
          await tx.run('INSERT INTO occasion_sources (id, url, content, is_shown, created_at, synced_at) VALUES (?, ?, ?, ?, ?, ?)', [s.id, s.url, JSON.stringify(s.content), s.isShown ? 1 : 0, s.createdAt, s.syncedAt]);
          changed += 1;
        }
        return changed;
      });
    },
  };
}
