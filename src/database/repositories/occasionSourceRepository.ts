import type { OccasionFile } from '@/features/occasions/occasionFile';

import type { SqlDriver } from '../driver';

/** Occasions that came from a file or a service. They are replaced as a whole, never edited. */
export interface OccasionSource {
  id: string;
  /** Null for a file. */
  url: string | null;
  content: OccasionFile;
  isShown: boolean;
  createdAt: number;
  syncedAt: number;
  /** When the latest attempt failed. Null after a success. */
  failedAt: number | null;
}

export interface OccasionSourceRepository {
  list(): Promise<OccasionSource[]>;
  /** Replaces the content when the address is already known. */
  add(url: string | null, content: OccasionFile): Promise<void>;
  /** Does nothing when the source was removed in the meantime. */
  synced(id: string, content: OccasionFile): Promise<void>;
  failed(id: string): Promise<void>;
  setShown(id: string, isShown: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}

interface SourceRow {
  id: string;
  url: string | null;
  content: string;
  is_shown: number;
  created_at: number;
  synced_at: number;
  failed_at: number | null;
}

export function createOccasionSourceRepository(driver: SqlDriver, newId: () => string, now: () => number = Date.now): OccasionSourceRepository {
  return {
    async list() {
      const rows = await driver.all<SourceRow>('SELECT * FROM occasion_sources ORDER BY created_at, id');
      return rows.map((row) => ({
        id: row.id,
        url: row.url,
        // Checked before it was stored.
        content: JSON.parse(row.content) as OccasionFile,
        isShown: row.is_shown === 1,
        createdAt: row.created_at,
        syncedAt: row.synced_at,
        failedAt: row.failed_at,
      }));
    },
    add(url, content) {
      const time = now();
      return driver.run(
        `INSERT INTO occasion_sources (id, url, content, created_at, synced_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(url) DO UPDATE SET content = excluded.content, synced_at = excluded.synced_at, failed_at = NULL, is_shown = 1`,
        [newId(), url, JSON.stringify(content), time, time],
      );
    },
    synced(id, content) {
      return driver.run('UPDATE occasion_sources SET content = ?, synced_at = ?, failed_at = NULL WHERE id = ?', [JSON.stringify(content), now(), id]);
    },
    failed(id) {
      return driver.run('UPDATE occasion_sources SET failed_at = ? WHERE id = ?', [now(), id]);
    },
    setShown(id, isShown) {
      return driver.run('UPDATE occasion_sources SET is_shown = ? WHERE id = ?', [isShown ? 1 : 0, id]);
    },
    remove(id) {
      return driver.run('DELETE FROM occasion_sources WHERE id = ?', [id]);
    },
  };
}
