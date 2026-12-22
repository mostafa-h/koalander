import { openDatabaseAsync } from 'expo-sqlite';

import { createDriver, type SqlDriver } from './driver';

const DATABASE_NAME = 'koalander.db';

/** Uses only the async API: the sync one would need cross-origin isolation headers on web. */
export async function openExpoDriver(): Promise<SqlDriver> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  return createDriver({
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params = []) => {
      await db.runAsync(sql, params);
    },
    all: <T>(sql: string, params: (string | number | null)[] = []) => db.getAllAsync<T>(sql, params),
    first: <T>(sql: string, params: (string | number | null)[] = []) => db.getFirstAsync<T>(sql, params),
  });
}
