import { DatabaseSync } from 'node:sqlite';

import { createDriver, type SqlDriver } from './driver';
import { migrate } from './migrations';

/** Real SQLite in memory, for tests only. */
export function openTestDriver(): SqlDriver {
  const db = new DatabaseSync(':memory:');
  return createDriver({
    exec: async (sql) => db.exec(sql),
    run: async (sql, params = []) => {
      db.prepare(sql).run(...params);
    },
    all: async <T>(sql: string, params: (string | number | null)[] = []) => db.prepare(sql).all(...params) as T[],
    first: async <T>(sql: string, params: (string | number | null)[] = []) => (db.prepare(sql).get(...params) as T | undefined) ?? null,
  });
}

export async function openMigratedTestDriver(): Promise<SqlDriver> {
  const driver = openTestDriver();
  await migrate(driver);
  return driver;
}
