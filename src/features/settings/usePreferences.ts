import { useApp } from '@/features/app/AppProvider';
import { useDeviceLocale } from '@/services/deviceLocale';
import type { WeekStart } from '@/types/settings';
import { calendarSystems, type CalendarSystem } from '@/utils/calendarSystem';

export interface Preferences {
  hour24: boolean;
  weekStart: WeekStart;
  calendar: CalendarSystem;
}

/** The clock, week start and calendar to use, after applying the person's own choices. */
export function usePreferences(): Preferences {
  const { settings } = useApp();
  const device = useDeviceLocale();
  const calendar = calendarSystems[settings.calendar ?? device.calendar];
  // The Shamsi week begins on Saturday whatever the device's own region does.
  const weekStart = settings.weekStart ?? (calendar.id === 'shamsi' ? 6 : device.weekStart);
  return { hour24: device.hour24, weekStart, calendar };
}
