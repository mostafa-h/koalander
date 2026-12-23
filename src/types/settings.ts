export type ThemePreference = 'system' | 'light' | 'dark';
/** 0 = Sunday, 1 = Monday, 6 = Saturday. `null` follows the calendar and the device. */
export type WeekStart = 0 | 1 | 6;
export type CalendarId = 'gregorian' | 'shamsi';
export type LanguageId = 'en' | 'fa';

/** Faces of the big clock. Each is a font file and a widget layout named `clock_…`. */
export const CLOCK_FONTS = ['aladin', 'arizonia', 'imperial', 'bitcount', 'latin'] as const;
export type ClockFont = (typeof CLOCK_FONTS)[number];
export type DaySurface = 'solid' | 'glass' | 'clear';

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
  /** `null` follows the language: Aladin, or Persian digits. */
  clockFont: ClockFont | null;
  /** Colors of the big clock, as `#RRGGBB`. */
  clockColor: string;
  clockDotColor: string;
  /** The day dial. A color of `null` follows the rest of the look. */
  daySurface: DaySurface;
  dayBackground: string | null;
  dayText: string | null;
  dayRing: string | null;
  /** Android: reach past the widget, toward the edge of the screen. */
  dayToEdge: boolean;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockFont: null, clockColor: '#FAF9E0', clockDotColor: '#95C13D', daySurface: 'solid', dayBackground: null, dayText: null, dayRing: null, dayToEdge: false };
