import { createContext, useContext, type PropsWithChildren } from 'react';
import { StyleSheet, useColorScheme, useWindowDimensions, type TextStyle, type ViewStyle } from 'react-native';

import type { ThemePreference } from '@/types/settings';

import { darkPalette, lightPalette, WIDE_WIDTH, type Palette } from './tokens';

interface Theme {
  colors: Palette;
  isDark: boolean;
}

const LIGHT: Theme = { colors: lightPalette, isDark: false };
const DARK: Theme = { colors: darkPalette, isDark: true };
const ThemeContext = createContext<Theme>(LIGHT);

export function ThemeProvider({ preference, children }: PropsWithChildren<{ preference: ThemePreference }>) {
  const system = useColorScheme();
  const isDark = preference === 'system' ? system === 'dark' : preference === 'dark';
  return <ThemeContext.Provider value={isDark ? DARK : LIGHT}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): Theme => useContext(ThemeContext);

/** Builds a StyleSheet once per palette, shared by every component that uses it. */
export function themedStyles<T extends Record<string, ViewStyle | TextStyle>>(build: (colors: Palette) => T): () => T {
  const cache = new Map<Palette, T>();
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
