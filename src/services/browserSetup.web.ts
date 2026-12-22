/** Asks the browser not to clear saved data, and makes the site work offline. Failure is harmless. */
export async function prepareBrowser(): Promise<void> {
  await navigator.storage?.persist?.().catch(() => false);
  const isDesktopApp = '__TAURI_INTERNALS__' in window;
  if (!isDesktopApp && !__DEV__ && 'serviceWorker' in navigator) {
    await navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }
}
