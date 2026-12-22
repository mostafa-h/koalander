import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { DayKey } from '@/types/event';

import { shiftDay, startOfDayMs, toDayKey } from './days';

/** Today's date, kept right across midnight and after the device sleeps. */
export function useToday(): DayKey {
  const [today, setToday] = useState(() => toDayKey(Date.now()));
  useEffect(() => {
    const refresh = () => setToday(toDayKey(Date.now()));
    const timer = setTimeout(refresh, startOfDayMs(shiftDay(today, 1)) - Date.now() + 1000);
    const subscription = AppState.addEventListener('change', refresh);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);
  return today;
}
