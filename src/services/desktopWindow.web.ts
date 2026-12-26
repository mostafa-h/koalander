import type { OnClose } from '@/types/settings';

import type { WindowAction } from './desktopWindow';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: { invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown> };
  }
}

export const isDesktopApp: boolean = typeof window !== 'undefined' && window.__TAURI_INTERNALS__ !== undefined;

export const invoke = async (command: string, args?: Record<string, unknown>): Promise<unknown> => window.__TAURI_INTERNALS__?.invoke(command, args);

/** Sent by src-tauri/src/closing.rs. */
const CLOSE = 'koalander-close';

function order(command: string, args?: Record<string, unknown>): void {
  invoke(command, args).catch((error: unknown) => console.error('The window did not obey', error));
}

export const controlWindow = (action: WindowAction): void => order(`plugin:window|${action}`);
export const setOnClose = (choice: OnClose, open: string, quit: string): void => order('set_on_close', { choice, open, quit });
export const leaveWindow = (quits: boolean): void => order('leave', { quit: quits });

export function followClose(ask: () => void): () => void {
  window.addEventListener(CLOSE, ask);
  return () => window.removeEventListener(CLOSE, ask);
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
