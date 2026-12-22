import type { Migration } from './index';

export const occasionSources: Migration = {
  version: 3,
  async up(tx) {
    await tx.exec(`
      CREATE TABLE occasion_sources (
        id TEXT PRIMARY KEY NOT NULL,
        url TEXT UNIQUE,
        content TEXT NOT NULL,
        is_shown INTEGER NOT NULL DEFAULT 1 CHECK (is_shown IN (0, 1)),
        created_at INTEGER NOT NULL,
        synced_at INTEGER NOT NULL,
        failed_at INTEGER
      );
    `);
  },
};
