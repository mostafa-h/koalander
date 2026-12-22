import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Lora_400Regular_Italic } from '@expo-google-fonts/lora/400Regular_Italic';
import { Lora_500Medium } from '@expo-google-fonts/lora/500Medium';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider as NavigationTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { EmptyState, LoadingState } from '@/components/common/States';
import { ToastHost } from '@/components/common/ToastHost';
import { AppProvider, useApp } from '@/features/app/AppProvider';
import { ThemeProvider, useIsWide, useTheme } from '@/theme/ThemeProvider';

export const unstable_settings = { initialRouteName: '(main)' };

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Lora_400Regular_Italic, Lora_500Medium });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider
          fallback={(state) => (
            <ThemeProvider preference="system">
              <Backdrop>
                {state.status === 'loading' && <LoadingState label="Opening your calendar" />}
                {state.status === 'waiting' && <EmptyState title="Already open in another tab" message="Koalander works in one tab at a time to keep your data safe. Close the other tab and this one will take over." />}
                {state.status === 'error' && <EmptyState title="Your calendar could not be opened" message={state.message} />}
              </Backdrop>
            </ThemeProvider>
          )}
        >
          <Themed />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Backdrop({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.background }}>{children}</View>;
}

function Themed() {
  const { settings } = useApp();
  return (
    <ThemeProvider preference={settings.theme}>
      <Navigation />
      <ToastHost />
    </ThemeProvider>
  );
}

function Navigation() {
  const { colors, isDark } = useTheme();
  const isWide = useIsWide();
  const base = isDark ? DarkTheme : DefaultTheme;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
    // Scroll bars and form controls follow the chosen theme too.
    if (Platform.OS === 'web') document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [colors.background, isDark]);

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
        <Stack.Screen name="(main)" options={{ presentation: 'card', animation: 'none', contentStyle: { backgroundColor: colors.background } }} />
      </Stack>
    </NavigationTheme>
  );
}
