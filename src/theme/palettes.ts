import data from '../../assets/palettes.json';

import { clearerOn, contrast, isLight, mix, tinted } from '@/utils/color';

import { darkPalette, lightPalette, type Palette } from './tokens';

/** Two colors that all the others are worked out from. */
export interface Scheme {
  id: string;
  /** The neutral behind everything. */
  paper: string;
  /** The one bold color. */
  accent: string;
}

export const SCHEMES: readonly Scheme[] = data;
export const DEFAULT_SCHEME = 'orange';
/** The most of their own that a person can keep. */
export const MOST_OWN = 12;

const INK = '#1A1A1A';
const WHITE = '#FFFFFF';
/** Below this the accent is too faint for letters and thin lines. */
const VISIBLE = 2;

/** The chosen colors. Anything unknown is the app's own. */
export function findScheme(id: string, own: readonly Scheme[]): Scheme {
  return [...SCHEMES, ...own].find((s) => s.id === id) ?? { id: DEFAULT_SCHEME, paper: lightPalette.background, accent: lightPalette.accent };
}

/** Everything the app draws with, readable whatever two colors were chosen. */
export function paletteOf({ id, paper, accent }: Scheme, isDark: boolean): Palette {
  if (id === DEFAULT_SCHEME) return isDark ? darkPalette : lightPalette;
  const base = isDark ? darkPalette : lightPalette;
  const background = isDark ? tinted(paper, 0.14, 0.088) : clearerOn(INK, paper, 8);
  const surface = mix(background, WHITE, isDark ? 0.05 : 0.35);
  const text = isDark ? tinted(paper, 0.2, 0.9) : INK;
  const readable = (color: string, ratio: number) => clearerOn(background, clearerOn(surface, color, ratio), ratio);
  return {
    ...base,
    background,
    surface,
    primary: text,
    onPrimary: isDark ? background : mix(background, WHITE, 0.65),
    accent,
    onAccent: isLight(accent) ? (contrast(INK, accent) >= 4.5 ? INK : '#000000') : WHITE,
    accentInk: contrast(accent, background) >= VISIBLE ? accent : text,
    secondary: mix(background, text, isDark ? 0.16 : 0.09),
    text,
    muted: readable(mix(background, text, isDark ? 0.65 : 0.62), 4.6),
    border: mix(background, text, isDark ? 0.18 : 0.12),
    danger: readable(base.danger, 4.6),
    category: Object.fromEntries(Object.entries(base.category).map(([name, color]) => [name, readable(color, 3.1)])) as Palette['category'],
  };
}

/** Whether the chosen day would look like any other: those are black, gray or white. */
export function isWeakAccent(accent: string): boolean {
  const parts = [1, 3, 5].map((at) => parseInt(accent.slice(at, at + 2), 16));
  return Math.max(...parts) - Math.min(...parts) < 60 || contrast(accent, INK) < 1.4;
}

/** The accent on a widget's pale card, a little darker if it would not be seen. */
export const accentOnCard = (accent: string): string => clearerOn('#F0F0F0', accent, VISIBLE);
