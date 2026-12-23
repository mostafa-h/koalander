export type WidgetKind = 'clock' | 'day';

export interface WidgetConfig {
  calendar: string;
  language: string;
  months: readonly string[];
  weekdays: readonly string[];
  /** Names the widget's layout. */
  clockFace: string;
  clockColor: string;
  dotColor: string;
  day: { surface: string; background: string | null; text: string | null; ring: string | null; toEdge: boolean };
}

/** Only Android has home screen widgets so far. */
export function configureWidgets(_config: WidgetConfig): void {}
export const canAddWidgets = (): boolean => false;
export const addWidget = (_kind: WidgetKind): boolean => false;
