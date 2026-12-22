import { useMemo } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { useQuery } from '@/features/app/useQuery';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useDataRevision } from '@/store/dataRevision';
import type { DayKey } from '@/types/event';
import type { Occasion, OccasionDraft } from '@/types/occasion';

import { occasionsByDay } from './occasionsByDay';

const NONE: Occasion[] = [];

export const useOwnOccasions = (): Occasion[] => useQuery('occasions', (r) => r.occasions.list()).data ?? NONE;

export function useOccasionsByDay(from: DayKey, to: DayKey) {
  const own = useOwnOccasions();
  const language = useLanguage();
  const { iranianOccasions, internationalOccasions } = useApp().settings;
  return useMemo(
    () => occasionsByDay(from, to, { own, sets: { shamsi: iranianOccasions, gregorian: internationalOccasions }, language }),
    [from, to, own, iranianOccasions, internationalOccasions, language],
  );
}

export function useOccasionActions() {
  const { occasions } = useApp().repositories;
  const changed = useDataRevision((s) => s.changed);
  return {
    save: async (id: string | null, draft: OccasionDraft) => {
      if (id) await occasions.update(id, draft);
      else await occasions.create(draft);
      changed();
    },
    remove: async (id: string) => {
      await occasions.remove(id);
      changed();
    },
  };
}
