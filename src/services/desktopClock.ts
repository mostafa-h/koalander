import type { Settings } from '@/types/settings';

/** Only the Windows app can put a clock on the desktop. */
export const hasDesktopClock: boolean = false;

export const isDesktopClockOn = (): boolean => false;

export function showDesktopClock(_isOn: boolean): void {}

/** Hands the look of the clock to its window. */
export function shareSettings(_settings: Settings): void {}

/** What the calendar handed over last, and again whenever that changes. Returns a way to stop. */
export function followSettings(_onChange: (settings: Partial<Settings>) => void): () => void {
  return () => undefined;
}
