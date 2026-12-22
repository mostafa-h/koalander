import type { Category, CategoryColor, CategoryDraft } from '@/types/event';

import type { SqlDriver } from '../driver';

export interface CategoryRepository {
  list(): Promise<Category[]>;
  create(draft: CategoryDraft): Promise<Category>;
  update(id: string, draft: CategoryDraft): Promise<void>;
  /** Events in the category are kept and become uncategorised. */
  remove(id: string): Promise<void>;
}

interface CategoryRow {
  id: string;
  name: string;
  color_key: string;
  sort_order: number;
  created_at: number;
  updated_at: number;
}

export function createCategoryRepository(driver: SqlDriver, newId: () => string, now: () => number = Date.now): CategoryRepository {
  return {
    async list() {
      const rows = await driver.all<CategoryRow>('SELECT * FROM categories ORDER BY sort_order, name');
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        color: row.color_key as CategoryColor,
        sortOrder: row.sort_order,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
    },
    create(draft) {
      return driver.transaction(async (tx) => {
        const next = await tx.first<{ n: number }>('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM categories');
        const category: Category = { ...draft, id: newId(), sortOrder: next?.n ?? 0, createdAt: now(), updatedAt: now() };
        await tx.run(
          'INSERT INTO categories (id, name, color_key, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
          [category.id, category.name, category.color, category.sortOrder, category.createdAt, category.updatedAt],
        );
        return category;
      });
    },
    async update(id, draft) {
      await driver.run('UPDATE categories SET name = ?, color_key = ?, updated_at = ? WHERE id = ?', [draft.name, draft.color, now(), id]);
    },
    async remove(id) {
      await driver.transaction(async (tx) => {
        await tx.run('UPDATE events SET category_id = NULL, updated_at = ? WHERE category_id = ?', [now(), id]);
        await tx.run('DELETE FROM categories WHERE id = ?', [id]);
      });
    },
  };
}
