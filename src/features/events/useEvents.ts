import { useMemo } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { useQuery } from '@/features/app/useQuery';
import { useStrings } from '@/i18n/LanguageProvider';
import { useDataRevision } from '@/store/dataRevision';
import { useToastStore } from '@/store/toastStore';
import type { CalendarEvent, DayKey, EventDraft } from '@/types/event';
import { groupByDay } from '@/utils/calendar';

const NONE: CalendarEvent[] = [];

export function useEventsByDay(from: DayKey, to: DayKey) {
  const query = useQuery(`events:${from}:${to}`, async (r) => groupByDay(await r.events.listInRange(from, to), from, to));
  return { ...query, days: query.data ?? new Map<DayKey, CalendarEvent[]>() };
}

export function useDayEvents(day: DayKey) {
  const query = useQuery(`day:${day}`, (r) => r.events.listInRange(day, day));
  return { ...query, events: query.isCurrent ? (query.data ?? NONE) : NONE };
}

export const useEvent = (id: string) => useQuery(`event:${id}`, (r) => r.events.get(id));

export const useEventSearch = (text: string) => useQuery(`search:${text}`, (r) => r.events.search(text));

export function useEventActions() {
  const { events } = useApp().repositories;
  const changed = useDataRevision((s) => s.changed);
  const showToast = useToastStore((s) => s.show);
  const t = useStrings();

  return useMemo(
    () => ({
      save: async (id: string | null, draft: EventDraft) => {
        if (id) await events.update(id, draft);
        else await events.create(draft);
        changed();
      },
      remove: async (event: CalendarEvent) => {
        await events.remove(event.id);
        changed();
        showToast(t.deleted(event.title.length > 40 ? `${event.title.slice(0, 40)}…` : event.title), {
          label: t.undo,
          run: () => {
            events.restore(event.id).then(changed, () => showToast(t.restoreFailed));
          },
        });
      },
    }),
    [events, changed, showToast, t],
  );
}
