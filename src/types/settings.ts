export type ThemePreference = 'system' | 'light' | 'dark';
/** 0 = Sunday, 1 = Monday, 6 = Saturday. `null` follows the calendar and the device. */
export type WeekStart = 0 | 1 | 6;
export type CalendarId = 'gregorian' | 'shamsi';
export type LanguageId = 'en' | 'fa';

export interface Settings {
  theme: ThemePreference;
  weekStart: WeekStart | null;
  /** `null` follows the language and the device. */
  calendar: CalendarId | null;
  /** `null` follows the device. */
  language: LanguageId | null;
  /** Show ready-made occasions of each calendar. */
  iranianOccasions: boolean;
  internationalOccasions: boolean;
  /** Colors of the big clock, as `#RRGGBB`. */
  clockColor: string;
  clockDotColor: string;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockColor: '#FAF9E0', clockDotColor: '#95C13D' };
