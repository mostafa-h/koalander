export type WidgetKind = 'clock' | 'day';

export interface WidgetConfig {
  calendar: string;
  language: string;
  months: readonly string[];
  weekdays: readonly string[];
  /** Names the widget's layout. */
  clockFace: string;
  /** 1 fills the widget. */
  clockSize: number;
  clockSurface: string;
  clockBackground: string | null;
  clockColor: string;
  dotColor: string;
  /** The word for it. */
  today: string;
  day: { face: string; size: number; swipes: boolean; surface: string; background: string | null; text: string | null; ring: string | null; toEdge: boolean };
}

/** Only Android has home screen widgets so far. */
export function configureWidgets(_config: WidgetConfig): void {}
export const canAddWidgets = (): boolean => false;
export const addWidget = (_kind: WidgetKind): boolean => false;
