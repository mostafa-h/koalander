import type { OnClose } from '@/types/settings';

/** Whether the app has a window of its own to manage, as on Windows. */
export const isDesktopApp: boolean = false;

/** Calls the Rust side of the app. */
export const invoke = async (_command: string, _args?: Record<string, unknown>): Promise<unknown> => undefined;

export type WindowAction = 'minimize' | 'toggle_maximize' | 'close';

export function controlWindow(_action: WindowAction): void {}

/** Says what closing the window does, and how the menu beside the Windows clock reads. */
export function setOnClose(_choice: OnClose, _open: string, _quit: string): void {}

/** Hears when the person wants to close the window and is to be asked. Returns a way to stop. */
export function followClose(_ask: () => void): () => void {
  return () => undefined;
}

/** Ends the app, or hides its window while it runs on. */
export function leaveWindow(_quits: boolean): void {}

/** Tells whether the window fills the screen, now and after every change. Returns a way to stop. */
export function followMaximized(_onChange: (isMaximized: boolean) => void): () => void {
  return () => undefined;
}
