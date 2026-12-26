import { useEffect } from 'react';

import { useSettings } from '@/features/app/AppProvider';
import { hasDesktopClock, isDesktopClockOn, shareSettings, showDesktopClock } from '@/services/desktopClock';

/** Opens the clock on the Windows desktop if it was there before, and keeps its look up to date. */
export function useDesktopClock(): void {
  const settings = useSettings();
  useEffect(() => {
    if (hasDesktopClock) shareSettings(settings);
  }, [settings]);
  useEffect(() => {
    if (hasDesktopClock && isDesktopClockOn()) showDesktopClock(true);
  }, []);
}
