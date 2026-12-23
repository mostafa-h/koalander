import { iconSvg } from '@/features/appearance/appIcons';

/** The desktop app has no tab to show an icon on. */
export const canChangeIcon = typeof window !== 'undefined' && !('__TAURI_INTERNALS__' in window);

/** The icon of the browser's tab. That of an installed web app is fixed by the browser. */
export function chooseIcon(id: string): void {
  if (!canChangeIcon) return;
  document.querySelectorAll('link[rel~="icon"]').forEach((old) => old.remove());
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(iconSvg(id))}`;
  document.head.append(link);
}
