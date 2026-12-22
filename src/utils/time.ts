import { toLatinDigits, type Language } from '@/i18n/language';
import type { DayKey } from '@/types/event';

import { fromDayKey } from './days';

export const MINUTES_PER_DAY = 1440;

/** The moment a wall clock shows `minutes` past midnight on that day, even when clocks change. */
export function atMinutes(day: DayKey, minutes: number): number {
  const date = fromDayKey(day);
  date.setHours(0, minutes, 0, 0);
  return date.getTime();
}

export const minutesOf = (time: number): number => {
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes();
};

export function formatMinutes(minutes: number, hour24: boolean, language: Language): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = String(minutes % 60).padStart(2, '0');
  if (hour24) return language.digits(`${String(hour).padStart(2, '0')}:${minute}`);
  return `${language.digits(`${hour % 12 || 12}:${minute}`)} ${hour < 12 ? language.am : language.pm}`;
}

export const formatTime = (time: number, hour24: boolean, language: Language): string => formatMinutes(minutesOf(time), hour24, language);

/** Reads what people type: `9`, `930`, `9:30`, `9.30pm`, `21:15`, `۲:۳۰ ب.ظ`. Returns null when it is not a time. */
export function parseTime(text: string): number | null {
  const plain = toLatinDigits(text).trim().replace(/\s*(ق|ب)\.?\s?ظ\.?$/, (_, half) => (half === 'ب' ? 'pm' : 'am'));
  const match = /^(\d{1,2})(?:[:. ]?(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(plain);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.toLowerCase();
  if (minute > 59) return null;
  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === 'p' ? 12 : 0);
  }
  return hour > 23 ? null : hour * 60 + minute;
}
