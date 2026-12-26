/** Whether the app has a window of its own to manage, as on Windows. */
export const isDesktopApp: boolean = false;

/** Calls the Rust side of the app. */
export const invoke = async (_command: string, _args?: Record<string, unknown>): Promise<unknown> => undefined;

export type WindowAction = 'minimize' | 'toggle_maximize' | 'close';

export function controlWindow(_action: WindowAction): void {}

/** Tells whether the window fills the screen, now and after every change. Returns a way to stop. */
export function followMaximized(_onChange: (isMaximized: boolean) => void): () => void {
  return () => undefined;
}
