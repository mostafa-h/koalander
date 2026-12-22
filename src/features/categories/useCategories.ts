import { useMemo } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { useQuery } from '@/features/app/useQuery';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useDataRevision } from '@/store/dataRevision';
import type { Category, CategoryDraft } from '@/types/event';

import { translateStarter } from './starterNames';

const NONE: Category[] = [];

export function useCategories(): Category[] {
  const language = useLanguage();
  const stored = useQuery('categories', (r) => r.categories.list()).data ?? NONE;
  return useMemo(() => stored.map((category) => translateStarter(category, language)), [stored, language]);
}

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
