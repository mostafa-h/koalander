import type { SqlDriver } from '../driver';
import { initial } from './001_initial';
import { occasions } from './002_occasions';
import { occasionSources } from './003_occasion_sources';

export interface Migration {
  version: number;
  up(tx: SqlDriver): Promise<void>;
}

export class NewerDatabaseError extends Error {
  constructor() {
    super('The database was written by a newer version of the app');
  }
}

/** Append only. Never edit a migration that has shipped. */
export const migrations: Migration[] = [initial, occasions, occasionSources];

export async function migrate(driver: SqlDriver, list: Migration[] = migrations): Promise<void> {
  const row = await driver.first<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = list.at(-1)?.version ?? 0;
  if (current > latest) {
    throw new NewerDatabaseError();
  }
  for (const migration of list) {
    if (migration.version <= current) continue;
    await driver.transaction(async (tx) => {
      await migration.up(tx);
      await tx.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
