import type { Occasion, OccasionDraft } from '@/types/occasion';
import type { CalendarId } from '@/types/settings';

import type { SqlDriver } from '../driver';

export interface OccasionRepository {
  list(): Promise<Occasion[]>;
  create(draft: OccasionDraft): Promise<void>;
  update(id: string, draft: OccasionDraft): Promise<void>;
  remove(id: string): Promise<void>;
}

interface OccasionRow {
  id: string;
  name: string;
  calendar: CalendarId;
  month: number;
  day: number;
  created_at: number;
  updated_at: number;
}

export function createOccasionRepository(driver: SqlDriver, newId: () => string, now: () => number = Date.now): OccasionRepository {
  return {
    async list() {
      const rows = await driver.all<OccasionRow>('SELECT * FROM occasions ORDER BY calendar, month, day, name');
      return rows.map(({ created_at, updated_at, ...row }) => ({ ...row, createdAt: created_at, updatedAt: updated_at }));
    },
    create({ name, calendar, month, day }) {
      const time = now();
      return driver.run('INSERT INTO occasions (id, name, calendar, month, day, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [newId(), name, calendar, month, day, time, time]);
    },
    update(id, { name, calendar, month, day }) {
      return driver.run('UPDATE occasions SET name = ?, calendar = ?, month = ?, day = ?, updated_at = ? WHERE id = ?', [name, calendar, month, day, now(), id]);
    },
    remove(id) {
      return driver.run('DELETE FROM occasions WHERE id = ?', [id]);
    },
  };
}
