import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme, useWindowDimensions, type TextStyle, type ViewStyle } from 'react-native';

import type { ThemePreference } from '@/types/settings';

import { DEFAULT_SCHEME, findScheme, paletteOf, type Scheme } from './palettes';
import { lightPalette, WIDE_WIDTH, type Palette } from './tokens';

interface Theme {
  colors: Palette;
  isDark: boolean;
}

const ThemeContext = createContext<Theme>({ colors: lightPalette, isDark: false });
const OWN = findScheme(DEFAULT_SCHEME, []);

export function ThemeProvider({ preference, scheme = OWN, children }: PropsWithChildren<{ preference: ThemePreference; scheme?: Scheme }>) {
  const system = useColorScheme();
  const isDark = preference === 'system' ? system === 'dark' : preference === 'dark';
  const { id, paper, accent } = scheme;
  const theme = useMemo(() => ({ colors: paletteOf({ id, paper, accent }, isDark), isDark }), [id, paper, accent, isDark]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): Theme => useContext(ThemeContext);

/** Builds a StyleSheet once per palette, shared by every component that uses it. */
export function themedStyles<T extends Record<string, ViewStyle | TextStyle>>(build: (colors: Palette) => T): () => T {
  const cache = new WeakMap<Palette, T>();
  return function useThemedStyles() {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) {
      styles = StyleSheet.create(build(colors));
      cache.set(colors, styles);
    }
    return styles;
  };
}

export const useIsWide = (): boolean => useWindowDimensions().width >= WIDE_WIDTH;
