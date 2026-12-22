export type ThemePreference = 'system' | 'light' | 'dark';
/** 0 = Sunday, 1 = Monday, 6 = Saturday. `null` follows the device. */
export type WeekStart = 0 | 1 | 6;

export interface Settings {
  theme: ThemePreference;
  weekStart: WeekStart | null;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', weekStart: null };
