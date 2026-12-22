import { useApp } from '@/features/app/AppProvider';
import { useQuery } from '@/features/app/useQuery';
import { useDataRevision } from '@/store/dataRevision';
import type { Category, CategoryDraft } from '@/types/event';

const NONE: Category[] = [];

export const useCategories = (): Category[] => useQuery('categories', (r) => r.categories.list()).data ?? NONE;

export function useCategoryActions() {
  const { categories } = useApp().repositories;
  const changed = useDataRevision((s) => s.changed);
  return {
    save: async (id: string | null, draft: CategoryDraft) => {
      if (id) await categories.update(id, draft);
      else await categories.create(draft);
      changed();
    },
    remove: async (id: string) => {
      await categories.remove(id);
      changed();
    },
  };
}
