import type { Settings } from '@/types/settings';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: { invoke: (command: string, args: Record<string, unknown>) => Promise<unknown> };
  }
}

// Kept beside the database rather than in it: only one window can open that, and this belongs to one computer.
const IS_ON = 'koalander-desktop-clock';
const SETTINGS = 'koalander-desktop-settings';

export const hasDesktopClock: boolean = typeof window !== 'undefined' && window.__TAURI_INTERNALS__ !== undefined;

export const isDesktopClockOn = (): boolean => localStorage.getItem(IS_ON) === 'true';

export function showDesktopClock(isOn: boolean): void {
  localStorage.setItem(IS_ON, String(isOn));
  window.__TAURI_INTERNALS__?.invoke('show_desktop_clock', { on: isOn }).catch((error: unknown) => console.error('The desktop clock failed', error));
}

export function shareSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS, JSON.stringify(settings));
}

export function followSettings(onChange: (settings: Partial<Settings>) => void): () => void {
  const read = () => onChange(JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') as Partial<Settings>);
  // Browsers send this to every window but the one that made the change.
  const onStorage = (event: StorageEvent) => {
    if (event.key === SETTINGS) read();
  };
  read();
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
