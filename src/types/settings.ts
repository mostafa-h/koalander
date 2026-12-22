export type ThemePreference = 'system' | 'light' | 'dark';
/** 0 = Sunday, 1 = Monday, 6 = Saturday. `null` follows the calendar and the device. */
export type WeekStart = 0 | 1 | 6;
export type CalendarId = 'gregorian' | 'shamsi';

export interface Settings {
  theme: ThemePreference;
  weekStart: WeekStart | null;
  /** `null` follows the device. */
  calendar: CalendarId | null;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', weekStart: null, calendar: null };
