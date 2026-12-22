import type { DaySurface } from '@/types/settings';
import { isLight } from '@/utils/color';

/** The text color of the day dial: the chosen one, else one that can be read. Null follows light and dark. */
export function dayInk(surface: DaySurface, background: string | null, chosen: string | null): string | null {
  if (chosen) return chosen;
  if (surface !== 'solid') return '#FFFFFF';
  if (background) return isLight(background) ? '#1A1A1A' : '#FFFFFF';
  return null;
}
