import type { WidgetPlan } from '@/features/clock/widgetPlans';
import type { DayKey } from '@/types/event';

export type WidgetKind = 'clock' | 'day';

export interface WidgetConfig {
  calendar: string;
  language: string;
  months: readonly string[];
  weekdays: readonly string[];
  /** Names the font of the digits. */
  clockFace: string;
  /** 1 fills the widget. */
  clockSize: number;
  clockSurface: string;
  clockBackground: string | null;
  clockColor: string;
  dotColor: string;
  clockStyle: string;
  /** The word for it. */
  today: string;
  /** What only some styles say. `more` and `daysLeft` have # for the number. */
  words: { narrowWeekdays: readonly string[]; otherMonths: readonly string[]; weekStart: number; nothingPlanned: string; allDone: string; more: string; daysLeft: string };
  /** Only what the person chose to show. */
  plans: Record<DayKey, WidgetPlan[]>;
  day: { style: string; face: string; size: number; pages: boolean; surface: string; background: string | null; text: string | null; ring: string | null; accent: string; toEdge: boolean };
}

/** Takes a `WidgetConfig` as JSON. Only Android has home screen widgets so far. */
export function configureWidgets(_json: string): void {}
export const canAddWidgets = (): boolean => false;
export const addWidget = (_kind: WidgetKind): boolean => false;
export const countWidgets = (_kind: WidgetKind): number => 0;
