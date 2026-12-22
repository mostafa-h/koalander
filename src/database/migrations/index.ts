import type { SqlDriver } from '../driver';
import { initial } from './001_initial';

export interface Migration {
  version: number;
  up(tx: SqlDriver): Promise<void>;
}

/** Append only. Never edit a migration that has shipped. */
export const migrations: Migration[] = [initial];

export async function migrate(driver: SqlDriver, list: Migration[] = migrations): Promise<void> {
  const row = await driver.first<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = list.at(-1)?.version ?? 0;
  if (current > latest) {
    throw new Error('This calendar was saved by a newer version of the app. Please update to open it.');
  }
  for (const migration of list) {
    if (migration.version <= current) continue;
    await driver.transaction(async (tx) => {
      await migration.up(tx);
      await tx.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
