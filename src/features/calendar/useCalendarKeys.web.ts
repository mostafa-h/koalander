import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

import { useLanguage } from '@/i18n/LanguageProvider';

import type { CalendarKeys } from './useCalendarKeys';

const SHORTCUT_KEYS: Record<string, string> = { KeyT: 't', KeyN: 'n', Slash: '/' };

/** Arrows move between days, Page Up and Down between months, T today, N new event, / search. */
export function useCalendarKeys(keys: CalendarKeys): void {
  const isFocused = useIsFocused();
  const forward = useLanguage().isRTL ? -1 : 1;
  useEffect(() => {
    if (!isFocused) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.ctrlKey || event.metaKey || event.altKey || target?.closest('input, textarea, [role="radiogroup"]')) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: () => keys.moveDay(-forward),
        ArrowRight: () => keys.moveDay(forward),
        ArrowUp: () => keys.moveDay(-7),
        ArrowDown: () => keys.moveDay(7),
        PageUp: () => keys.moveMonth(-1),
        PageDown: () => keys.moveMonth(1),
        t: keys.today,
        n: () => keys.create(),
        '/': keys.search,
      };
      // A Persian keyboard types other letters with the same keys.
      const action = actions[event.key] ?? (event.key.length === 1 && event.key > '\u007f' ? actions[SHORTCUT_KEYS[event.code] ?? ''] : undefined);
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
}
