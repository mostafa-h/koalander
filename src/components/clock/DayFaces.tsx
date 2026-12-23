import { dayFace, dayFontFamily } from '@/features/clock/clockFace';
import type { WidgetPlan } from '@/features/clock/widgetPlans';
import { usePreferences } from '@/features/settings/usePreferences';
import type { Language } from '@/i18n/language';
import { useLanguage } from '@/i18n/LanguageProvider';
import type { DayKey } from '@/types/event';
import type { DayFont, DayStyle, WeekStart } from '@/types/settings';
import { calendarSystems, type CalendarSystem } from '@/utils/calendarSystem';
import { isLight } from '@/utils/color';
import { fromDayKey, shiftDay } from '@/utils/days';

import { Drawing, DrawingView, FAINT, FULL, MUTED } from './Drawing';

// The measures match modules/home-widgets/.../DayFaces.kt.
const LINE = 38;
const CELL = 52;
const ROW = 54;

interface Scene {
  day: DayKey;
  language: Language;
  calendar: CalendarSystem;
  weekStart: WeekStart;
  /** What is planned on the day itself, without what is over. */
  plans: WidgetPlan[];
  hasPlans: (day: DayKey) => boolean;
  numerals: string;
  strong: string;
  plain: string;
}

interface Props {
  style: DayStyle;
  day: DayKey;
  /** The space there is. The agenda fills it, the others fit in. */
  width: number;
  height: number;
  /** The size of the letters in the agenda, which always fills its space. */
  zoom: number;
  font: DayFont | null;
  plans: WidgetPlan[];
  hasPlans: (day: DayKey) => boolean;
  ink: string;
  accent: string;
  behind: string;
}

/** The day in one of the styles of the date widget. */
export function DayFaceView({ style, day, width, height, zoom, font, plans, hasPlans, ink, accent, behind }: Props) {
  const language = useLanguage();
  const { calendar, weekStart } = usePreferences();
  const { isRTL } = language;
  const scene: Scene = { day, language, calendar, weekStart, plans, hasPlans, numerals: dayFontFamily(dayFace(font, isRTL)), strong: isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold', plain: isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular' };
  const drawing = style === 'agenda' ? agenda(scene, width, height, zoom) : DRAWINGS[style](scene);
  return <DrawingView drawing={drawing} width={Math.min(width, (height * drawing.width) / drawing.height)} colors={{ ink, accent, top: isLight(accent) ? '#1A1A1A' : '#FFFFFF', behind }} />;
}

const twoDigits = (value: number) => String(value).padStart(2, '0');
const monthName = (language: Language, calendar: CalendarSystem, month: number) => language.months[calendar.id][month - 1] ?? '';
const weekdayOf = (language: Language, day: DayKey) => language.weekdays[fromDayKey(day).getDay()] ?? '';
const count = (language: Language, words: string, value: number) => words.replace('#', language.digits(value));

/** Only stands for the ring among the other styles; the real one is DayDial. */
function dial({ day, language, calendar, numerals, strong, plain }: Scene): Drawing {
  const d = new Drawing(360, 320);
  d.circle(-110, 160, 210, 3, 'ink');
  d.disc(100, 160, 8);
  for (const [offset, x, y] of [[-1, 112, 62], [1, 112, 258]] as const) d.text(language.digits(twoDigits(calendar.partsOf(shiftDay(day, offset)).day)), x, y, 48, numerals, { opacity: FAINT });
  d.text(language.digits(twoDigits(calendar.partsOf(day).day)), 122, 160, 76, numerals);
  d.text(monthName(language, calendar, calendar.partsOf(day).month), 232, 142, 28, strong, { room: 128, fits: true });
  d.text(weekdayOf(language, day), 232, 178, 28, plain, { opacity: MUTED, room: 128, fits: true });
  return d;
}

function number(scene: Scene): Drawing {
  const { day, language, calendar, plans, numerals, strong, plain } = scene;
  const lines = Math.min(plans.length, 3);
  const date = calendar.partsOf(day);
  const d = new Drawing(360, 300 + (lines > 0 ? 24 + lines * LINE : 0));
  d.text(language.digits(twoDigits(date.day)), 0, 92, 220, numerals, { color: 'accent' });
  d.text(monthName(language, calendar, date.month).toUpperCase(), 2, 212, 44, strong, { room: 350, fits: true });
  d.text(weekdayOf(language, day), 2, 264, 34, plain, { opacity: MUTED, room: 240, fits: true });
  d.text(language.digits(date.year), 356, 264, 34, plain, { opacity: MUTED, align: 'end', room: 110 });
  list(d, scene, 330, lines);
  return d;
}

function duo(scene: Scene): Drawing {
  const { day, language, calendar, plans, numerals, strong, plain } = scene;
  const other = calendarSystems[calendar.id === 'shamsi' ? 'gregorian' : 'shamsi'];
  const lines = Math.min(plans.length, 3);
  const date = calendar.partsOf(day);
  const otherDate = other.partsOf(day);
  const d = new Drawing(380, 290 + (lines > 0 ? 24 + lines * LINE : 0));
  d.text(language.digits(twoDigits(date.day)), 95, 100, 150, numerals, { align: 'center', room: 200 });
  d.circle(285, 100, 80, 7, 'accent');
  d.text(language.digits(twoDigits(otherDate.day)), 285, 100, 78, numerals, { align: 'center', room: 140 });
  d.text(monthName(language, calendar, date.month), 95, 212, 32, strong, { align: 'center', room: 180, fits: true });
  d.text(monthName(language, other, otherDate.month), 285, 212, 32, strong, { align: 'center', room: 180, fits: true });
  d.text(weekdayOf(language, day), 190, 262, 30, plain, { opacity: MUTED, align: 'center' });
  list(d, scene, 318, lines);
  return d;
}

/** One line for each plan. The last one says how many more there are. */
function list(d: Drawing, { language, plans, strong, plain }: Scene, top: number, lines: number) {
  plans.slice(0, lines).forEach((plan, i) => {
    const y = top + (i + 0.5) * LINE - 10;
    if (i === lines - 1 && plans.length > lines) {
      d.text(count(language, language.t.more, plans.length - lines + 1), 28, y, 26, plain, { opacity: MUTED });
      return;
    }
    if (plan.isOccasion) d.circle(9, y, 7, 4, 'accent');
    else d.disc(9, y, 6, 'accent');
    d.text(plan.title, 28, y, 26, strong, { room: d.width - 30, ...(plan.hour !== '' && { before: startOf(plan) }) });
  });
}

const startOf = ({ hour, minute, half }: WidgetPlan) => `${hour}:${minute}${half && ` ${half}`}`;

function month({ day, language, calendar, weekStart, hasPlans, strong, plain }: Scene): Drawing {
  const date = calendar.partsOf(day);
  const first = shiftDay(day, 1 - date.day);
  const length = calendar.daysInMonth(date.year, date.month);
  const before = (fromDayKey(first).getDay() - weekStart + 7) % 7;
  const d = new Drawing(364, 100 + Math.ceil((before + length) / 7) * CELL);
  d.text(monthName(language, calendar, date.month), 6, 24, 34, strong, { room: 240, fits: true });
  d.text(language.digits(date.year), 358, 24, 30, plain, { opacity: MUTED, align: 'end', room: 110 });
  for (let i = 0; i < 7; i++) d.text(language.narrowWeekdays[(weekStart + i) % 7] ?? '', 26 + i * CELL, 74, 18, plain, { opacity: MUTED, align: 'center', room: CELL });
  for (let i = 0; i < length; i++) {
    const x = 26 + ((before + i) % 7) * CELL;
    const y = 122 + Math.floor((before + i) / 7) * CELL;
    circledDay(d, x, y, 21, 20, i + 1 - date.day, language.digits(i + 1), strong, plain);
    if (hasPlans(shiftDay(first, i))) d.disc(x, y + 26, 3.5, 'accent');
  }
  return d;
}

/** A day as in the app's calendar: gone, today, or to come. */
export function circledDay(d: Drawing, x: number, y: number, radius: number, size: number, offset: number, text: string, strong: string, plain: string) {
  const middle = { align: 'center', room: radius * 2.4 } as const;
  d.disc(x, y, radius, offset === 0 ? 'accent' : 'ink', offset === 0 ? 1 : offset < 0 ? FULL : FAINT);
  d.text(text, x, y, size, offset === 0 ? strong : plain, { ...middle, color: offset === 0 ? 'top' : offset < 0 ? 'behind' : 'ink', opacity: offset > 0 ? FULL : 1 });
}

/** Fills its space: a taller widget shows more. */
function agenda(scene: Scene, width: number, height: number, zoom: number): Drawing {
  const { day, language, calendar, plans, hasPlans, numerals, strong, plain } = scene;
  const unit = Math.min(1, Math.max(0.5, width / 330)) * zoom;
  const d = new Drawing(width / unit, height / unit);
  const date = calendar.partsOf(day);
  const rows = Math.max(0, Math.floor((d.height - 92) / ROW));
  d.text(language.digits(twoDigits(date.day)), 0, 38, 84, numerals, { color: 'accent', room: 150 });
  d.text(monthName(language, calendar, date.month), 124, 22, 26, strong, { room: d.width - 124 });
  d.text(weekdayOf(language, day), 124, 54, 24, plain, { opacity: MUTED, room: d.width - 124 });
  if (plans.length === 0 && rows > 0) d.text(hasPlans(day) ? language.t.allDone : language.t.nothingPlanned, 0, 92 + ROW / 2, 24, plain, { opacity: MUTED });
  plans.slice(0, rows).forEach((plan, i) => {
    const top = 92 + i * ROW;
    const y = top + ROW / 2;
    d.rule(top);
    if (i === rows - 1 && plans.length > rows) {
      d.text(count(language, language.t.more, plans.length - rows + 1), 0, y, 24, plain, { opacity: MUTED });
      return;
    }
    if (plan.isOccasion) d.circle(14, y, 10, 5, 'accent');
    else if (plan.hour === '') d.text(plan.time, 0, y, 20, strong, { opacity: MUTED, room: 92, fits: true });
    else {
      // Hours stand left of minutes in every language.
      const hour = plan.hour.length * 27;
      const [from, aside] = language.isRTL ? [30, 0] : [0, hour + 5];
      d.text(plan.hour, from, y, 42, numerals, { room: 80 });
      d.text(plan.minute, aside, y - 9, 18, strong, { opacity: MUTED, room: 40 });
      if (plan.half) d.text(plan.half, aside, y + 11, 13, plain, { opacity: MUTED, room: 40 });
    }
    const start = plan.isOccasion ? 36 : 104;
    d.text(plan.title, start, y, 25, strong, { room: d.width - start });
  });
  return d;
}

/** Twelve months of dots. */
function year({ day, language, calendar, numerals, plain }: Scene): Drawing {
  const today = calendar.partsOf(day);
  const d = new Drawing(372, 320);
  let left = 0;
  for (let m = 1; m <= 12; m++) {
    for (let i = 1; i <= calendar.daysInMonth(today.year, m); i++) {
      const offset = m === today.month ? i - today.day : m - today.month;
      if (offset > 0) left++;
      d.disc(6 + (i - 1) * 12, 82 + (m - 1) * 20.8, offset === 0 ? 9 : 4.3, offset === 0 ? 'accent' : 'ink', offset === 0 ? 1 : offset < 0 ? FULL : FAINT);
    }
  }
  d.text(language.digits(today.year), 2, 26, 48, numerals, { room: 170 });
  d.text(count(language, language.t.daysLeft, left), 368, 30, 24, plain, { opacity: MUTED, align: 'end', room: 200 });
  return d;
}

const DRAWINGS: Record<Exclude<DayStyle, 'agenda'>, (scene: Scene) => Drawing> = { dial, number, month, duo, year };
