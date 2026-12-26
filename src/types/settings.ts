import { DEFAULT_SCHEME, type Scheme } from '@/theme/palettes';

import icons from '../../assets/icons.json';
import sounds from '../../assets/sounds.json';

export type ThemePreference = 'system' | 'light' | 'dark';
/** 0 = Sunday, 1 = Monday, 6 = Saturday. `null` follows the calendar and the device. */
export type WeekStart = 0 | 1 | 6;
export type CalendarId = 'gregorian' | 'shamsi';
export type LanguageId = 'en' | 'fa';

/** Faces of the big clock. Each is a font file and a widget layout named `clock_…`. */
export const CLOCK_FONTS = ['aladin', 'arizonia', 'imperial', 'bitcount', 'koalander', 'latin'] as const;
export type ClockFont = (typeof CLOCK_FONTS)[number];
/** Numbers of the day dial: those of the clock, or the app's own letters. */
export const DAY_FONTS = ['inter', ...CLOCK_FONTS] as const;
export type DayFont = (typeof DAY_FONTS)[number];
/** What lies behind a widget. */
export const SURFACES = ['solid', 'glass', 'frost', 'clear'] as const;
export type Surface = (typeof SURFACES)[number];
export const SIZES = ['small', 'medium', 'large', 'largest'] as const;
export type Size = (typeof SIZES)[number];

/** The events of a day: start times set large, or the hours of the day as circles. */
export const AGENDA_STYLES = ['times', 'hours'] as const;
export type AgendaStyle = (typeof AGENDA_STYLES)[number];

/** How a day comes into view: out of its circle, as a layer over the calendar, or in the space above it. */
export const DAY_PLACES = ['bubble', 'layer', 'plain'] as const;
export type DayPlace = (typeof DAY_PLACES)[number];

/** The days of the calendar, from full circles to sharp squares. */
export const DAY_SHAPES = ['circle', 'softest', 'soft', 'slight', 'square'] as const;
export type DayShape = (typeof DAY_SHAPES)[number];
/** How the colors of the days change over a month, when they are not all the same. */
export const GRADIENTS = ['gentle', 'fade', 'light', 'two', 'accent', 'reverse'] as const;
export type Gradient = (typeof GRADIENTS)[number];
export const DAY_FILLS = ['solid', ...GRADIENTS] as const;
export type DayFill = (typeof DAY_FILLS)[number];
/** What closing the window does on Windows: the app can run on beside the clock there. */
export const ON_CLOSE = ['ask', 'stay', 'quit'] as const;
export type OnClose = (typeof ON_CLOSE)[number];
/** In pixels. */
export const WIDEST_GAP = 40;

/** How the clock widget shows the time. All but the first also show the date. */
export const CLOCK_STYLES = ['stacked', 'line', 'ring', 'orbit', 'hands', 'week'] as const;
export type ClockStyle = (typeof CLOCK_STYLES)[number];

/** How the date widget shows the day. */
export const DAY_STYLES = ['dial', 'number', 'month', 'duo', 'agenda', 'year'] as const;
export type DayStyle = (typeof DAY_STYLES)[number];

/** The app icons, each a launcher entry on Android. */
export const APP_ICONS = icons.map((icon) => icon.id);

/** What the circles of the calendar sound like, made by scripts/make-sounds.js. */
export type Sound = keyof typeof sounds;
export const SOUNDS = Object.keys(sounds) as Sound[];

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
  clockSize: Size;
  clockSurface: Surface;
  /** `null` is chosen to suit the digits. */
  clockBackground: string | null;
  /** Colors of the big clock, as `#RRGGBB`. */
  clockColor: string;
  clockDotColor: string;
  clockStyle: ClockStyle;
  /** The calendar of each widget. `null` is that of the app. */
  clockCalendar: CalendarId | null;
  dayCalendar: CalendarId | null;
  /** The language of each widget. `null` is that of the app. */
  clockLanguage: LanguageId | null;
  dayLanguage: LanguageId | null;
  /** The date widget. A color of `null` follows the rest of the look. */
  dayFont: DayFont | null;
  daySize: Size;
  daySurface: Surface;
  dayBackground: string | null;
  dayText: string | null;
  dayRing: string | null;
  /** Android: reach past the widget, toward the edge of the screen. */
  dayToEdge: boolean;
  /** Android: taps on the sides of the date widget lead to other days. The dial always turns. */
  daySwipes: boolean;
  dayStyle: DayStyle;
  /** Show events and occasions on the date widget, where others may see them. */
  dayPlans: boolean;
  /** Pops along with the circles of the calendar. */
  popSound: boolean;
  sound: Sound;
  agendaStyle: AgendaStyle;
  dayPlace: DayPlace;
  /** Show events and occasions before a date is chosen. A layer never does. */
  alwaysShowDay: boolean;
  dayShape: DayShape;
  dayFill: DayFill;
  /** The space between the days in pixels. `null` spreads them over the width. */
  dayGap: number | null;
  /** The app's colors: the name of a ready-made pair, or of one in `ownSchemes`. */
  scheme: string;
  ownSchemes: readonly Scheme[];
  appIcon: string;
  onClose: OnClose;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'system', weekStart: null, calendar: null, language: null, iranianOccasions: false, internationalOccasions: false, clockFont: null, clockSize: 'largest', clockSurface: 'clear', clockBackground: null, clockColor: '#FAF9E0', clockDotColor: '#95C13D', dayFont: null, daySize: 'medium', daySurface: 'solid', dayBackground: null, dayText: null, dayRing: null, dayToEdge: false, daySwipes: false, popSound: true, sound: 'pop', agendaStyle: 'times', dayPlace: 'bubble', alwaysShowDay: false, dayShape: 'circle', dayFill: 'solid', dayGap: null, clockStyle: 'stacked', clockCalendar: null, dayCalendar: null, clockLanguage: null, dayLanguage: null, dayStyle: 'dial', dayPlans: false, scheme: DEFAULT_SCHEME, ownSchemes: [], appIcon: 'orange', onClose: 'ask' };
