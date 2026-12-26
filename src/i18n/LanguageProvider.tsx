import { getLocales, useLocales } from 'expo-localization';
import { LocaleProvider } from 'expo-router';
import { createContext, useContext, useLayoutEffect, type PropsWithChildren } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type TextStyle, type ViewProps } from 'react-native';

import type { LanguageId } from '@/types/settings';

import { english, languages, type Language } from './language';

const pick = (preference: LanguageId | null, deviceCode: string | null | undefined): Language =>
  languages[preference ?? (deviceCode === 'fa' ? 'fa' : 'en')];

/** For code outside components. */
export const resolveLanguage = (preference: LanguageId | null): Language => pick(preference, getLocales()[0]?.languageCode);

const LanguageContext = createContext<Language>(english);

export const useLanguage = (): Language => useContext(LanguageContext);
export const useStrings = (): Language['t'] => useLanguage().t;

/** Provides the language and lays everything inside out in its direction, without a restart. */
export function LanguageProvider({ preference, children }: PropsWithChildren<{ preference: LanguageId | null }>) {
  const [locale] = useLocales();
  const language = pick(preference, locale?.languageCode);

  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = language.id;
    document.documentElement.dir = language.isRTL ? 'rtl' : 'ltr';
  }, [language]);

  return (
    <LanguageContext.Provider value={language}>
      <LocaleProvider direction={language.isRTL ? 'rtl' : 'ltr'}>
        <Directed isRTL={language.isRTL} style={{ flex: 1 }}>{children}</Directed>
      </LocaleProvider>
    </LanguageContext.Provider>
  );
}

/** Another language for a part of the screen that arranges itself, such as a sample of a widget. */
export function Speaking({ language, children }: PropsWithChildren<{ language: Language }>) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>;
}

/** A view with a fixed layout direction. Browsers take it as an attribute, phones as a style. */
export function Directed({ isRTL, style, ...props }: ViewProps & { isRTL: boolean }) {
  const direction = isRTL ? 'rtl' : 'ltr';
  return Platform.OS === 'web' ? <View {...props} {...{ dir: direction }} style={style} /> : <View {...props} style={[{ direction }, style]} />;
}

const PERSIAN_FONTS: Record<string, string> = {
  Inter_400Regular: 'Vazirmatn_400Regular',
  Inter_500Medium: 'Vazirmatn_500Medium',
  Inter_600SemiBold: 'Vazirmatn_600SemiBold',
  InterTight_700Bold: 'Vazirmatn_700Bold',
};

/**
 * Fits a text style to the language. Persian uses its own font, needs taller lines, and must not
 * be letter-spaced because its letters join.
 */
export function textStyleFor(language: Language, base: TextStyle, style?: StyleProp<TextStyle>): TextStyle {
  // Browsers align each text by its own first letter, so an English title would jump to the other side.
  const align: TextStyle = Platform.OS === 'web' ? { textAlign: language.isRTL ? 'right' : 'left' } : {};
  if (!language.isRTL) return StyleSheet.flatten([align, base, style]) ?? base;
  const lineHeight = base.lineHeight === undefined ? undefined : Math.max(base.lineHeight, Math.round((base.fontSize ?? 16) * 1.5));
  const merged = StyleSheet.flatten([align, base, { lineHeight }, style]) ?? base;
  return { ...merged, letterSpacing: 0, fontFamily: PERSIAN_FONTS[merged.fontFamily ?? ''] ?? merged.fontFamily };
}
