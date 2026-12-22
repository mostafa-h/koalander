import type { CategoryColor } from '@/types/event';

export interface Palette {
  background: string;
  surface: string;
  primary: string;
  onPrimary: string;
  /** Decoration only: too light for text. */
  secondary: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  scrim: string;
  category: Record<CategoryColor, string>;
}

export const lightPalette: Palette = {
  background: '#F5F1E8',
  surface: '#FFFCF6',
  primary: '#53634A',
  onPrimary: '#FFFCF6',
  secondary: '#A6AD96',
  text: '#292B27',
  muted: '#6B6860',
  border: '#E7E1D5',
  danger: '#9C3D2B',
  scrim: 'rgba(41, 43, 39, 0.35)',
  category: { moss: '#53634A', clay: '#A65A3E', ochre: '#9A7420', slate: '#4A6478', plum: '#74506F', teal: '#3B706C', rose: '#A14B5C', stone: '#6F6A60' },
};

export const darkPalette: Palette = {
  background: '#1B1D19',
  surface: '#242721',
  primary: '#A9BC9A',
  onPrimary: '#1B1D19',
  secondary: '#6F7A61',
  text: '#ECE8DD',
  muted: '#A5A296',
  border: '#383B33',
  danger: '#E08E7B',
  scrim: 'rgba(0, 0, 0, 0.55)',
  category: { moss: '#A9BC9A', clay: '#D9957C', ochre: '#D9B565', slate: '#93B0C6', plum: '#C49CBE', teal: '#86BDB7', rose: '#DE98A5', stone: '#B3AEA2' },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 6, md: 10, pill: 999 } as const;
/** Smallest comfortable touch target. */
export const TOUCH = 44;
/** At this width the layout becomes two panes with a side bar. */
export const WIDE_WIDTH = 860;

export const font = {
  heading: 'Lora_500Medium',
  headingItalic: 'Lora_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: font.heading, fontSize: 32, lineHeight: 40 },
  title: { fontFamily: font.heading, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: font.heading, fontSize: 19, lineHeight: 26 },
  italic: { fontFamily: font.headingItalic, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: font.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
} as const;
export type TextVariant = keyof typeof typography;
