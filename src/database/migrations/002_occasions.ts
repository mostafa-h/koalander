import type { Migration } from './index';

export const occasions: Migration = {
  version: 2,
  async up(tx) {
    await tx.exec(`
      CREATE TABLE occasions (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        calendar TEXT NOT NULL CHECK (calendar IN ('gregorian', 'shamsi')),
        month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
        day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 31),
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  },
};
