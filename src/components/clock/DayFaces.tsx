import { useSettings } from '@/features/app/AppProvider';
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
import { wordWidth } from './wordWidth';

// The measures match modules/home-widgets/.../DayFaces.kt.
const CELL = 52;
const ROW = 54;
const LINE = 38;

/** Stands for a list, too small to be read. */
const sample = ({ digits }: Language): WidgetPlan[] => [
  { title: '●●●●●', isOccasion: true, time: '', hour: '', minute: '', half: '', ends: null },
  { title: '●●●', isOccasion: false, time: '', hour: digits(9), minute: digits(30), half: '', ends: null },
];

interface Scene {
  day: DayKey;
  language: Language;
  calendar: CalendarSystem;
  weekStart: WeekStart;
  /** What is planned on a day and not over yet. */
  plansOf: (day: DayKey) => readonly WidgetPlan[];
  /** Said by an agenda without any plans. */
  empty: string;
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
  font: DayFont | null;
  ink: string;
  accent: string;
  behind: string;
  /** 1 fills the space. */
  size?: number;
  /** Left out for a sample. */
  plansOf?: Scene['plansOf'];
  /** Whether today had plans that are over. */
  isDone?: boolean;
}

const NONE: readonly WidgetPlan[] = [];

/** The date in every style but the turning dial, of which it only shows a sample: see DayDial.tsx. */
export function DayFaceView({ style, day, width, height, font, ink, accent, behind, size = 1, plansOf, isDone = false }: Props) {
  const language = useLanguage();
  const { calendar, weekStart } = usePreferences(useSettings().dayCalendar);
  const { isRTL, t } = language;
  const examples = style === 'agenda' ? sample(language) : NONE;
  const scene: Scene = { day, language, calendar, weekStart, plansOf: plansOf ?? (() => examples), empty: isDone ? t.allDone : t.nothingPlanned, numerals: dayFontFamily(dayFace(font, isRTL)), strong: isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold', plain: isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular' };
  const drawing = style === 'agenda' ? agenda(scene, width, height, size) : DRAWINGS[style](scene);
  const room = style === 'agenda' ? 1 : size;
  return <DrawingView drawing={drawing} width={room * Math.min(width, (height * drawing.width) / drawing.height)} colors={{ ink, accent, top: isLight(accent) ? '#1A1A1A' : '#FFFFFF', behind }} />;
}

const twoDigits = (value: number) => String(value).padStart(2, '0');
const monthName = (language: Language, calendar: CalendarSystem, month: number) => language.months[calendar.id][month - 1] ?? '';
const weekdayOf = (language: Language, day: DayKey) => language.weekdays[fromDayKey(day).getDay()] ?? '';
const count = (language: Language, words: string, value: number) => words.replace('#', language.digits(value));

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
  const { day, language, calendar, numerals, strong, plain } = scene;
  const date = calendar.partsOf(day);
  const d = new Drawing(360, 300 + listHeight(scene));
  d.text(language.digits(twoDigits(date.day)), 0, 92, 220, numerals, { color: 'accent' });
  d.text(monthName(language, calendar, date.month).toUpperCase(), 2, 212, 44, strong, { room: 350, fits: true });
  d.text(weekdayOf(language, day), 2, 264, 34, plain, { opacity: MUTED, room: 240, fits: true });
  d.text(language.digits(date.year), 356, 264, 34, plain, { opacity: MUTED, align: 'end', room: 110 });
  list(d, scene, 330);
  return d;
}

function duo(scene: Scene): Drawing {
  const { day, language, calendar, numerals, strong, plain } = scene;
  const other = calendarSystems[calendar.id === 'shamsi' ? 'gregorian' : 'shamsi'];
  const date = calendar.partsOf(day);
  const otherDate = other.partsOf(day);
  const d = new Drawing(380, 290 + listHeight(scene));
  d.text(language.digits(twoDigits(date.day)), 95, 100, 150, numerals, { align: 'center', room: 200 });
  d.circle(285, 100, 80, 7, 'accent');
  d.text(language.digits(twoDigits(otherDate.day)), 285, 100, 78, numerals, { align: 'center', room: 140 });
  d.text(monthName(language, calendar, date.month), 95, 212, 32, strong, { align: 'center', room: 180, fits: true });
  d.text(monthName(language, other, otherDate.month), 285, 212, 32, strong, { align: 'center', room: 180, fits: true });
  d.text(weekdayOf(language, day), 190, 262, 30, plain, { opacity: MUTED, align: 'center' });
  list(d, scene, 318);
  return d;
}

const listLength = ({ day, plansOf }: Scene) => Math.min(plansOf(day).length, 3);
const listHeight = (scene: Scene) => (listLength(scene) > 0 ? 24 + listLength(scene) * LINE : 0);

/** One line for each plan. The last one says how many more there are. */
function list(d: Drawing, scene: Scene, top: number) {
  const { day, language, plansOf, strong, plain } = scene;
  const plans = plansOf(day);
  const lines = listLength(scene);
  plans.slice(0, lines).forEach((plan, i) => {
    const y = top + (i + 0.5) * LINE - 10;
    if (i === lines - 1 && plans.length > lines) {
      d.text(count(language, language.t.more, plans.length - lines + 1), 28, y, 26, plain, { opacity: MUTED, room: d.width - 30 });
      return;
    }
    if (plan.isOccasion) d.circle(9, y, 7, 4, 'accent');
    else d.disc(9, y, 6, 'accent');
    const time = plan.hour && [`${plan.hour}:${plan.minute}`, plan.half].filter(Boolean).join(' ');
    const used = time ? wordWidth(time, 26, plain) + 2 : 0;
    if (time) d.text(time, 28, y, 26, plain, { opacity: MUTED, room: used });
    const start = 28 + (time ? used + 10 : 0);
    d.text(plan.title, start, y, 26, strong, { room: d.width - 2 - start });
  });
}

function month({ day, language, calendar, weekStart, plansOf, strong, plain }: Scene): Drawing {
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
    if (plansOf(shiftDay(first, i)).length > 0) d.disc(x, y + 26, 3.5, 'accent');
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
function agenda(scene: Scene, width: number, height: number, size: number): Drawing {
  const { day, language, calendar, numerals, strong, plain } = scene;
  const plans = scene.plansOf(day);
  const unit = Math.min(1, Math.max(0.5, width / 330)) * size;
  const d = new Drawing(width / unit, height / unit);
  const date = calendar.partsOf(day);
  const rows = Math.max(0, Math.floor((d.height - 92) / ROW));
  const number = language.digits(twoDigits(date.day));
  const large = Math.min(84, (84 * 140) / wordWidth(number, 84, numerals));
  const beside = wordWidth(number, large, numerals) + 16;
  d.text(number, 0, 38, large, numerals, { color: 'accent', room: 150 });
  d.text(monthName(language, calendar, date.month), beside, 22, 26, strong, { room: d.width - beside });
  d.text(weekdayOf(language, day), beside, 54, 24, plain, { opacity: MUTED, room: d.width - beside });
  if (plans.length === 0 && rows > 0) d.text(scene.empty, 0, 92 + ROW / 2, 24, plain, { opacity: MUTED });
  plans.slice(0, rows).forEach((plan, i) => {
    const top = 92 + i * ROW;
    const y = top + ROW / 2;
    d.rule(top);
    if (i === rows - 1 && plans.length > rows) {
      d.text(count(language, language.t.more, plans.length - rows + 1), 0, y, 24, plain, { opacity: MUTED });
      return;
    }
    if (plan.isOccasion) d.circle(14, y, 10, 5, 'accent');
    else if (plan.hour) {
      // Hours stand left of minutes in every language.
      const big = Math.min(42, (42 * 62) / wordWidth(plan.hour, 42, numerals));
      const small = Math.max(wordWidth(plan.minute, 18, strong), wordWidth(plan.half, 13, plain));
      const [hour, minute] = language.isRTL ? [small + 5, 0] : [0, wordWidth(plan.hour, big, numerals) + 5];
      d.text(plan.hour, hour, y, big, numerals, { room: 80 });
      d.text(plan.minute, minute, y - 9, 18, strong, { opacity: MUTED, room: 40 });
      if (plan.half) d.text(plan.half, minute, y + 11, 13, plain, { opacity: MUTED, room: 40 });
    } else d.text(plan.time, 0, y, 20, strong, { opacity: MUTED, room: 92, fits: true });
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
