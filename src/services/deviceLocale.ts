import { useCalendars } from 'expo-localization';

import type { CalendarId, WeekStart } from '@/types/settings';

export const deviceTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

export interface DeviceLocale {
  hour24: boolean;
  weekStart: WeekStart;
  calendar: CalendarId;
}

/** Browsers leave some calendar settings out, so ask the language itself. */
function languageDefaults(): DeviceLocale {
  const options = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
  let firstDay = 1;
  try {
    const locale = new Intl.Locale(options.locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    firstDay = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1;
  } catch {
    // Monday is the international default.
  }
  return { hour24: options.hour12 !== true, weekStart: firstDay === 7 ? 0 : firstDay === 6 ? 6 : 1, calendar: options.calendar === 'persian' ? 'shamsi' : 'gregorian' };
}

let defaults: DeviceLocale | undefined;

export function useDeviceLocale(): DeviceLocale {
  const [calendar] = useCalendars();
  defaults ??= languageDefaults();
  // Localization numbers weekdays from 1 = Sunday to 7 = Saturday.
  const first = calendar?.firstWeekday ? calendar.firstWeekday - 1 : defaults.weekStart;
  return { hour24: calendar?.uses24hourClock ?? defaults.hour24, weekStart: first === 0 || first === 6 ? first : 1, calendar: calendar?.calendar ? (String(calendar.calendar) === 'persian' ? 'shamsi' : 'gregorian') : defaults.calendar };
}
