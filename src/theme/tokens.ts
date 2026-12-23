import type { CategoryColor } from '@/types/event';

export interface Palette {
  background: string;
  surface: string;
  primary: string;
  onPrimary: string;
  /** The chosen day. On the background it is only strong enough for very large type. */
  accent: string;
  onAccent: string;
  /** The accent for letters and thin lines: the text color where the accent would be too faint. */
  accentInk: string;
  /** Days still to come. */
  secondary: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  scrim: string;
  category: Record<CategoryColor, string>;
}

export const lightPalette: Palette = {
  background: '#DCD9D4',
  surface: '#E8E5E0',
  primary: '#1A1A1A',
  onPrimary: '#F3F1ED',
  accent: '#F4653B',
  onAccent: '#1A1A1A',
  accentInk: '#F4653B',
  secondary: '#CBC8BF',
  text: '#1A1A1A',
  muted: '#5F574A',
  border: '#C6C2B9',
  danger: '#A12D17',
  scrim: 'rgba(26, 26, 26, 0.45)',
  category: { moss: '#53634A', clay: '#A65A3E', ochre: '#9A7420', slate: '#4A6478', plum: '#74506F', teal: '#3B706C', rose: '#A14B5C', stone: '#6F6A60' },
};

export const darkPalette: Palette = {
  background: '#171716',
  surface: '#222120',
  primary: '#EAE7E1',
  onPrimary: '#171716',
  accent: '#F4653B',
  onAccent: '#171716',
  accentInk: '#F4653B',
  secondary: '#383633',
  text: '#EAE7E1',
  muted: '#A8A195',
  border: '#3D3B37',
  danger: '#F08A70',
  scrim: 'rgba(0, 0, 0, 0.6)',
  category: { moss: '#A9BC9A', clay: '#D9957C', ochre: '#D9B565', slate: '#93B0C6', plum: '#C49CBE', teal: '#86BDB7', rose: '#DE98A5', stone: '#B3AEA2' },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 6, md: 14, pill: 999 } as const;
/** Smallest comfortable touch target. */
export const TOUCH = 44;
/** At this width the layout becomes two panes. */
export const WIDE_WIDTH = 860;

export const font = {
  heading: 'InterTight_700Bold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: font.heading, fontSize: 32, lineHeight: 38, letterSpacing: -0.8 },
  title: { fontFamily: font.heading, fontSize: 25, lineHeight: 29, letterSpacing: -0.5 },
  heading: { fontFamily: font.heading, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  light: { fontFamily: font.body, fontSize: 21, lineHeight: 26, letterSpacing: -0.3 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: font.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
} as const;
export type TextVariant = keyof typeof typography;
