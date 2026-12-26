import { useMemo } from 'react';

import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import { useApp } from '@/features/app/AppProvider';
import { useQuery } from '@/features/app/useQuery';
import type { Language } from '@/i18n/language';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useDataRevision } from '@/store/dataRevision';
import type { DayKey } from '@/types/event';
import type { Occasion, OccasionDraft } from '@/types/occasion';

import { indexOccasions, occasionsByDay } from './occasionsByDay';

const NONE: Occasion[] = [];
const NO_SOURCES: OccasionSource[] = [];

export const useOwnOccasions = (): Occasion[] => useQuery('occasions', (r) => r.occasions.list()).data ?? NONE;
export const useOccasionSources = (): OccasionSource[] => useQuery('occasionSources', (r) => r.occasionSources.list()).data ?? NO_SOURCES;

export function useOccasionsByDay(from: DayKey, to: DayKey, other?: Language) {
  const own = useOwnOccasions();
  const imported = useOccasionSources();
  const usual = useLanguage();
  const language = other ?? usual;
  const { iranianOccasions, internationalOccasions } = useApp().settings;
  const index = useMemo(
    () => indexOccasions({ own, imported, sets: { shamsi: iranianOccasions, gregorian: internationalOccasions }, language }),
    [own, imported, iranianOccasions, internationalOccasions, language],
  );
  return useMemo(() => occasionsByDay(from, to, index), [from, to, index]);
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
