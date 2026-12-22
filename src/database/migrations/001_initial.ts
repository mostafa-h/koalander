import type { Migration } from './index';

/** Fixed ids, so the same starter category is recognised across devices and backups. */
const STARTER_CATEGORIES = [
  ['starter-personal', 'Personal', 'moss'],
  ['starter-work', 'Work', 'slate'],
  ['starter-family', 'Family', 'clay'],
  ['starter-health', 'Health', 'teal'],
] as const;

export const initial: Migration = {
  version: 1,
  async up(tx) {
    await tx.exec(`
      CREATE TABLE categories (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        color_key TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE events (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        is_all_day INTEGER NOT NULL,
        start_at INTEGER,
        end_at INTEGER,
        start_date TEXT,
        end_date TEXT,
        time_zone TEXT NOT NULL,
        category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        deleted_at INTEGER,
        CHECK (
          (is_all_day = 0 AND start_at IS NOT NULL AND end_at IS NOT NULL AND end_at >= start_at
            AND start_date IS NULL AND end_date IS NULL)
          OR
          (is_all_day = 1 AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date >= start_date
            AND start_at IS NULL AND end_at IS NULL)
        )
      );

      CREATE INDEX idx_events_timed ON events(start_at, end_at) WHERE deleted_at IS NULL AND is_all_day = 0;
      CREATE INDEX idx_events_all_day ON events(start_date, end_date) WHERE deleted_at IS NULL AND is_all_day = 1;
      CREATE INDEX idx_events_category ON events(category_id);

      CREATE TABLE settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    for (const [index, [id, name, color]] of STARTER_CATEGORIES.entries()) {
      await tx.run(
        'INSERT INTO categories (id, name, color_key, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, 0, 0)',
        [id, name, color, index],
      );
    }
  },
};
