import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

import type { CalendarKeys } from './useCalendarKeys';

/** Arrows move between days, Page Up and Down between months, T today, N new event, / search. */
export function useCalendarKeys(keys: CalendarKeys): void {
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('input, textarea, [role="radiogroup"]')) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => keys.moveDay(-1),
        ArrowRight: () => keys.moveDay(1),
        ArrowUp: () => keys.moveDay(-7),
        ArrowDown: () => keys.moveDay(7),
        PageUp: () => keys.moveMonth(-1),
        PageDown: () => keys.moveMonth(1),
        t: keys.today,
        n: () => keys.create(),
        '/': keys.search,
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}
