import { z } from 'zod';

import { MOST_OWN, type Scheme } from '@/theme/palettes';
import { AGENDA_STYLES, APP_ICONS, CLOCK_FONTS, CLOCK_STYLES, DAY_FILLS, DAY_FONTS, DAY_PLACES, DAY_SHAPES, DAY_STYLES, DEFAULT_SETTINGS, ON_CLOSE, SIZES, SOUNDS, SURFACES, WIDEST_GAP, type Settings } from '@/types/settings';
import { readColor } from '@/utils/color';

import type { SqlDriver } from '../driver';

export interface SettingsRepository {
  load(): Promise<Settings>;
  save(settings: Settings): Promise<void>;
}

const THEMES = ['system', 'light', 'dark'] as const;
const CALENDARS = ['gregorian', 'shamsi'] as const;
const LANGUAGES = ['en', 'fa'] as const;
const WEEK_STARTS = [0, 1, 6] as const;

const schemesSchema = z.array(z.object({ id: z.string().startsWith('own-'), paper: z.string(), accent: z.string() })).max(MOST_OWN);

function readSchemes(text: string | undefined): Scheme[] {
  try {
    return schemesSchema.parse(JSON.parse(text ?? '[]')).flatMap(({ id, ...pair }) => {
      const [paper, accent] = [readColor(pair.paper), readColor(pair.accent)];
      return paper && accent ? [{ id, paper, accent }] : [];
    });
  } catch {
    return [];
  }
}

const readGap = (text: string | undefined): number | null => (text !== undefined && /^\d{1,2}$/.test(text) && Number(text) <= WIDEST_GAP ? Number(text) : null);

export function createSettingsRepository(driver: SqlDriver): SettingsRepository {
  /** What the database holds, or will once the writes on their way are done. */
  let written = new Map<string, string>();
  return {
    async load() {
      const rows = await driver.all<{ key: string; value: string }>('SELECT key, value FROM settings');
      const stored = new Map(rows.map((row) => [row.key, row.value]));
      written = new Map(stored);
      return {
        theme: THEMES.find((theme) => theme === stored.get('theme')) ?? DEFAULT_SETTINGS.theme,
        weekStart: WEEK_STARTS.find((day) => String(day) === stored.get('weekStart')) ?? DEFAULT_SETTINGS.weekStart,
        calendar: CALENDARS.find((id) => id === stored.get('calendar')) ?? DEFAULT_SETTINGS.calendar,
        language: LANGUAGES.find((id) => id === stored.get('language')) ?? DEFAULT_SETTINGS.language,
        iranianOccasions: stored.get('iranianOccasions') === 'true',
        internationalOccasions: stored.get('internationalOccasions') === 'true',
        clockFont: CLOCK_FONTS.find((font) => font === stored.get('clockFont')) ?? DEFAULT_SETTINGS.clockFont,
        clockSize: SIZES.find((size) => size === stored.get('clockSize')) ?? DEFAULT_SETTINGS.clockSize,
        clockSurface: SURFACES.find((surface) => surface === stored.get('clockSurface')) ?? DEFAULT_SETTINGS.clockSurface,
        clockBackground: readColor(stored.get('clockBackground') ?? ''),
        clockColor: readColor(stored.get('clockColor') ?? '') ?? DEFAULT_SETTINGS.clockColor,
        clockDotColor: readColor(stored.get('clockDotColor') ?? '') ?? DEFAULT_SETTINGS.clockDotColor,
        dayFont: DAY_FONTS.find((font) => font === stored.get('dayFont')) ?? DEFAULT_SETTINGS.dayFont,
        daySize: SIZES.find((size) => size === stored.get('daySize')) ?? DEFAULT_SETTINGS.daySize,
        daySurface: SURFACES.find((surface) => surface === stored.get('daySurface')) ?? DEFAULT_SETTINGS.daySurface,
        dayBackground: readColor(stored.get('dayBackground') ?? ''),
        dayText: readColor(stored.get('dayText') ?? ''),
        dayRing: readColor(stored.get('dayRing') ?? ''),
        dayToEdge: stored.get('dayToEdge') === 'true',
        daySwipes: stored.get('daySwipes') === 'true',
        popSound: stored.get('popSound') !== 'false',
        sound: SOUNDS.find((sound) => sound === stored.get('sound')) ?? DEFAULT_SETTINGS.sound,
        agendaStyle: AGENDA_STYLES.find((style) => style === stored.get('agendaStyle')) ?? DEFAULT_SETTINGS.agendaStyle,
        dayPlace: DAY_PLACES.find((place) => place === stored.get('dayPlace')) ?? DEFAULT_SETTINGS.dayPlace,
        dayShape: DAY_SHAPES.find((shape) => shape === stored.get('dayShape')) ?? DEFAULT_SETTINGS.dayShape,
        dayFill: DAY_FILLS.find((fill) => fill === stored.get('dayFill')) ?? DEFAULT_SETTINGS.dayFill,
        dayGap: readGap(stored.get('dayGap')),
        alwaysShowDay: stored.get('alwaysShowDay') === 'true',
        clockStyle: CLOCK_STYLES.find((style) => style === stored.get('clockStyle')) ?? DEFAULT_SETTINGS.clockStyle,
        clockCalendar: CALENDARS.find((id) => id === stored.get('clockCalendar')) ?? DEFAULT_SETTINGS.clockCalendar,
        dayCalendar: CALENDARS.find((id) => id === stored.get('dayCalendar')) ?? DEFAULT_SETTINGS.dayCalendar,
        clockLanguage: LANGUAGES.find((id) => id === stored.get('clockLanguage')) ?? DEFAULT_SETTINGS.clockLanguage,
        dayLanguage: LANGUAGES.find((id) => id === stored.get('dayLanguage')) ?? DEFAULT_SETTINGS.dayLanguage,
        dayStyle: DAY_STYLES.find((style) => style === stored.get('dayStyle')) ?? DEFAULT_SETTINGS.dayStyle,
        dayPlans: stored.get('dayPlans') === 'true',
        scheme: stored.get('scheme') ?? DEFAULT_SETTINGS.scheme,
        ownSchemes: readSchemes(stored.get('ownSchemes')),
        appIcon: APP_ICONS.find((id) => id === stored.get('appIcon')) ?? DEFAULT_SETTINGS.appIcon,
        onClose: ON_CLOSE.find((choice) => choice === stored.get('onClose')) ?? DEFAULT_SETTINGS.onClose,
      };
    },
    async save(settings) {
      const changed = Object.entries(settings)
        .map(([key, value]) => [key, typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)] as const)
        .filter(([key, value]) => written.get(key) !== value);
      if (changed.length === 0) return;
      for (const [key, value] of changed) written.set(key, value);
      try {
        // One statement, so that an app closed right after a choice has kept it.
        await driver.run(`INSERT INTO settings (key, value) VALUES ${changed.map(() => '(?, ?)').join(', ')} ON CONFLICT(key) DO UPDATE SET value = excluded.value`, changed.flat());
      } catch (error) {
        // Written again with the next change.
        for (const [key] of changed) written.delete(key);
        throw error;
      }
    },
  };
}
