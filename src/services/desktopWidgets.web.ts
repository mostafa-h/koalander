import type { Settings } from '@/types/settings';

import type { DesktopWidget, SharedPlans } from './desktopWidgets';
import { invoke, isDesktopApp } from './desktopWindow';

// Kept beside the database rather than in it: only one window can open that, and this belongs to one computer.
const IS_ON: Record<DesktopWidget, string> = { clock: 'koalander-desktop-clock', date: 'koalander-desktop-date' };
const SETTINGS = 'koalander-desktop-settings';
const PLANS = 'koalander-desktop-plans';

export const hasDesktop: boolean = isDesktopApp;

export const isOnDesktop = (widget: DesktopWidget): boolean => localStorage.getItem(IS_ON[widget]) === 'true';

export function showOnDesktop(widget: DesktopWidget, isOn: boolean): void {
  localStorage.setItem(IS_ON[widget], String(isOn));
  invoke('show_desktop_widget', { name: widget, on: isOn }).catch((error: unknown) => console.error('The desktop widget failed', error));
}

export const shareSettings = (settings: Settings): void => localStorage.setItem(SETTINGS, JSON.stringify(settings));
export const sharePlans = (plans: SharedPlans): void => localStorage.setItem(PLANS, JSON.stringify(plans));

function follow<T>(key: string, onChange: (value: T) => void): () => void {
  const read = () => onChange(JSON.parse(localStorage.getItem(key) ?? '{}') as T);
  // Browsers send this to every window but the one that made the change.
  const onStorage = (event: StorageEvent) => {
    if (event.key === key) read();
  };
  read();
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export const followSettings = (onChange: (settings: Partial<Settings>) => void): (() => void) => follow(SETTINGS, onChange);
export const followPlans = (onChange: (plans: SharedPlans) => void): (() => void) => follow(PLANS, onChange);
