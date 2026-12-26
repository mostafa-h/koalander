import type { WindowAction } from './desktopWindow';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: { invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown> };
  }
}

export const isDesktopApp: boolean = typeof window !== 'undefined' && window.__TAURI_INTERNALS__ !== undefined;

export const invoke = async (command: string, args?: Record<string, unknown>): Promise<unknown> => window.__TAURI_INTERNALS__?.invoke(command, args);

export function controlWindow(action: WindowAction): void {
  invoke(`plugin:window|${action}`).catch((error: unknown) => console.error('The window did not obey', error));
}

export function followMaximized(onChange: (isMaximized: boolean) => void): () => void {
  if (!isDesktopApp) return () => undefined;
  const ask = () => {
    invoke('plugin:window|is_maximized').then((answer) => onChange(answer === true), () => undefined);
  };
  ask();
  window.addEventListener('resize', ask);
  return () => window.removeEventListener('resize', ask);
}
