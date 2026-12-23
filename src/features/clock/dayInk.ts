import type { Surface } from '@/types/settings';
import { isLight } from '@/utils/color';

/** The second color of the date styles, unless one is chosen. The ring instead follows the text. */
export const ACCENT = '#F4653B';
const DARK = '#1F1F1E';
const LIGHT = '#F0F0F0';

/** The text color of the day dial: the chosen one, else one that can be read. Null follows light and dark. */
export function dayInk(surface: Surface, background: string | null, chosen: string | null): string | null {
  if (chosen) return chosen;
  if (surface === 'glass' || surface === 'clear') return '#FFFFFF';
  if (background) return isLight(background) ? '#1A1A1A' : '#FFFFFF';
  return surface === 'frost' ? '#1A1A1A' : null;
}

/** The background of the day dial. Null follows light and dark. */
export function dayCard(surface: Surface, background: string | null, text: string | null): string | null {
  if (background) return background;
  if (surface === 'glass') return '#FFFFFF';
  return surface === 'frost' ? against(text) : null;
}

/** The background of the clock, whose digits always have a color of their own. */
export function clockCard(surface: Surface, background: string | null, digits: string): string {
  return background ?? (surface === 'glass' ? '#FFFFFF' : against(digits));
}

const against = (text: string | null): string => (text !== null && isLight(text) ? DARK : LIGHT);
