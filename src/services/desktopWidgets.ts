import type { WidgetPlan } from '@/features/clock/widgetPlans';
import type { DayKey } from '@/types/event';
import type { Settings } from '@/types/settings';

/** The small windows on the desktop, by the names of their windows in tauri.conf.json. */
export type DesktopWidget = 'clock' | 'date';
export type SharedPlans = Record<DayKey, WidgetPlan[]>;

/** Only the Windows app can put widgets on the desktop. */
export const hasDesktop: boolean = false;

export const isOnDesktop = (_widget: DesktopWidget): boolean => false;

export function showOnDesktop(_widget: DesktopWidget, _isOn: boolean): void {}

/** Hands their look to the windows. */
export function shareSettings(_settings: Settings): void {}

/** What the calendar handed over last, and again whenever that changes. Returns a way to stop. */
export function followSettings(_onChange: (settings: Partial<Settings>) => void): () => void {
  return () => undefined;
}

/** Only what may be shown on the desktop. */
export function sharePlans(_plans: SharedPlans): void {}

export function followPlans(_onChange: (plans: SharedPlans) => void): () => void {
  return () => undefined;
}
