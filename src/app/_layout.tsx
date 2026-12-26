import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { InterTight_700Bold } from '@expo-google-fonts/inter-tight/700Bold';
import { Vazirmatn_400Regular } from '@expo-google-fonts/vazirmatn/400Regular';
import { Vazirmatn_500Medium } from '@expo-google-fonts/vazirmatn/500Medium';
import { Vazirmatn_600SemiBold } from '@expo-google-fonts/vazirmatn/600SemiBold';
import { Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, SplashScreen, Slot, Stack, ThemeProvider as NavigationTheme, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EmptyState, LoadingState } from '@/components/common/States';
import { CloseQuestion } from '@/components/common/CloseQuestion';
import { WindowFrame } from '@/components/common/TitleBar';
import { ToastHost } from '@/components/common/ToastHost';
import { NewerDatabaseError } from '@/database/migrations';
import { AppProvider, useApp, type PendingState } from '@/features/app/AppProvider';
import { DesktopWidgets } from '@/features/clock/DesktopWidgets';
import { useHomeWidgets } from '@/features/clock/useHomeWidgets';
import { useOccasionSync } from '@/features/occasions/useOccasionSync';
import { LanguageProvider, useStrings } from '@/i18n/LanguageProvider';
import { chooseIcon } from '@/services/appIcon';
import { hasDesktop } from '@/services/desktopWidgets';
import { isDesktopApp } from '@/services/desktopWindow';
import { preparePops } from '@/services/popSound';
import { findScheme } from '@/theme/palettes';
import { ThemeProvider, useIsWide, useTheme } from '@/theme/ThemeProvider';

import clock_aladin from '../../modules/home-widgets/android/src/main/res/font/clock_aladin.ttf';
import clock_arizonia from '../../modules/home-widgets/android/src/main/res/font/clock_arizonia.ttf';
import clock_bitcount from '../../modules/home-widgets/android/src/main/res/font/clock_bitcount.ttf';
import clock_imperial from '../../modules/home-widgets/android/src/main/res/font/clock_imperial.ttf';
import clock_koalander from '../../modules/home-widgets/android/src/main/res/font/clock_koalander.ttf';
import clock_latin from '../../modules/home-widgets/android/src/main/res/font/clock_latin.ttf';
import clock_marks from '../../modules/home-widgets/android/src/main/res/font/clock_marks.ttf';
import clock_persian from '../../modules/home-widgets/android/src/main/res/font/clock_persian.ttf';
import dial_abril from '../../modules/home-widgets/android/src/main/res/font/dial_abril.ttf';
import dial_aladin from '../../modules/home-widgets/android/src/main/res/font/dial_aladin.ttf';
import dial_arizonia from '../../modules/home-widgets/android/src/main/res/font/dial_arizonia.ttf';
import dial_bitcount from '../../modules/home-widgets/android/src/main/res/font/dial_bitcount.ttf';
import dial_imperial from '../../modules/home-widgets/android/src/main/res/font/dial_imperial.ttf';
import dial_koalander from '../../modules/home-widgets/android/src/main/res/font/dial_koalander.ttf';
import dial_latin from '../../modules/home-widgets/android/src/main/res/font/dial_latin.ttf';

export const unstable_settings = { initialRouteName: 'index' };

void SplashScreen.preventAutoHideAsync();

/** Android has the fonts built in (see app.json); other platforms load them at launch. */
const FONT_WAIT_MS = 4000;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, InterTight_700Bold, Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold, clock_aladin, clock_arizonia, clock_bitcount, clock_imperial, clock_koalander, clock_latin, clock_marks, clock_persian, dial_abril, dial_aladin, dial_arizonia, dial_bitcount, dial_imperial, dial_koalander, dial_latin });
  const isDesktopWidget = usePathname().startsWith('/desktop-');
  const [waited, setWaited] = useState(false);
  // Plain system letters are better than an app that never opens.
  const ready = fontsLoaded || fontError !== null || waited;

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  if (isDesktopWidget) return <Slot />;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider
          fallback={(state) => (
            <LanguageProvider preference={null}>
              <ThemeProvider preference="system">
                <WindowFrame>
                  <Opening state={state} />
                </WindowFrame>
              </ThemeProvider>
            </LanguageProvider>
          )}
        >
          <Themed />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Opening({ state }: { state: PendingState }) {
  const { colors } = useTheme();
  const t = useStrings();
  const detail = state.status !== 'error' ? undefined : state.error instanceof NewerDatabaseError ? t.newerVersion : state.error instanceof Error ? state.error.message : String(state.error);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {state.status === 'loading' && <LoadingState label={t.opening} />}
      {state.status === 'waiting' && <EmptyState title={t.otherTab} message={t.otherTabHelp} />}
      {state.status === 'error' && <EmptyState title={t.openFailed} message={detail} />}
    </View>
  );
}

function Themed() {
  const { settings } = useApp();
  return (
    <LanguageProvider preference={settings.language}>
      <ThemeProvider preference={settings.theme} scheme={findScheme(settings.scheme, settings.ownSchemes)}>
        <WindowFrame>
          <Navigation />
          <ToastHost />
        </WindowFrame>
        {hasDesktop && <DesktopWidgets />}
        {isDesktopApp && <CloseQuestion />}
      </ThemeProvider>
    </LanguageProvider>
  );
}

function Navigation() {
  const { colors, isDark } = useTheme();
  const isWide = useIsWide();
  const { appIcon, popSound, sound } = useApp().settings;
  useHomeWidgets();
  useOccasionSync();
  const base = isDark ? DarkTheme : DefaultTheme;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    // Scroll bars and form controls follow the chosen theme too.
    if (Platform.OS !== 'web') return;
    const page = document.documentElement.style;
    page.colorScheme = isDark ? 'dark' : 'light';
    page.setProperty('--background', colors.background);
    page.setProperty('--accent', colors.accentInk);
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', colors.background));
  }, [colors.background, colors.accentInk, isDark]);
  useEffect(() => chooseIcon(appIcon), [appIcon]);
  useEffect(() => {
    if (popSound) preparePops(sound);
  }, [popSound, sound]);

  return (
    <NavigationTheme value={{ ...base, colors: { ...base.colors, background: colors.background, card: colors.background, text: colors.text, border: colors.border, primary: colors.primary } }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          title: 'Koalander',
          ...(isWide
            ? { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }
            : { animation: 'slide_from_bottom', contentStyle: { backgroundColor: colors.background } }),
        }}
      >
        <Stack.Screen name="index" options={{ presentation: 'card', animation: 'none', contentStyle: { backgroundColor: colors.background } }} />
      </Stack>
    </NavigationTheme>
  );
}
