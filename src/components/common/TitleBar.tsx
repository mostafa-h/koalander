import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Directed, useStrings } from '@/i18n/LanguageProvider';
import { controlWindow, followMaximized, isDesktopApp } from '@/services/desktopWindow';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Koala } from './States';

/** Zero where the system draws its own bar. */
export const TITLE_BAR_HEIGHT = isDesktopApp ? 34 : 0;

/** The plain arrow, as on every title bar, also over the name. */
const PLAIN = { cursor: 'default', userSelect: 'none' } as unknown as ViewStyle;

const MINIMIZE = 'M0.5 5.5H10.5';
const MAXIMIZE = 'M0.5 0.5H10.5V10.5H0.5Z';
const RESTORE = 'M0.5 2.5H8.5V10.5H0.5ZM2.5 2.5V0.5H10.5V8.5H8.5';
const CLOSE = 'M0.5 0.5L10.5 10.5M10.5 0.5L0.5 10.5';
/** As in every Windows program. */
const CLOSE_RED = '#C42B1C';

/** Puts the app in a window of its own colors: the bar on top that Windows would draw in its own. */
export function WindowFrame({ children }: { children: ReactNode }) {
  if (!isDesktopApp) return children;
  return (
    <View style={{ flex: 1 }}>
      <TitleBar />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

function TitleBar() {
  const styles = useStyles();
  const t = useStrings();
  const [isMaximized, setMaximized] = useState(false);
  useEffect(() => followMaximized(setMaximized), []);
  return (
    // The buttons stay on the right in every language, as in other programs with a bar like this.
    <Directed isRTL={false} style={styles.bar}>
      {/* Tauri moves the window by this part, and fills the screen on a double click. */}
      <View testID="title-bar" {...{ dataSet: { tauriDragRegion: 'deep' } }} style={[styles.name, PLAIN]}>
        <Koala size={20} />
        <AppText variant="caption" color="muted">Koalander</AppText>
      </View>
      <Control label={t.minimize} shape={MINIMIZE} onPress={() => controlWindow('minimize')} />
      <Control label={isMaximized ? t.restoreSize : t.maximize} shape={isMaximized ? RESTORE : MAXIMIZE} onPress={() => controlWindow('toggle_maximize')} />
      <Control isClose label={t.closeWindow} shape={CLOSE} onPress={() => controlWindow('close')} />
    </Directed>
  );
}

function Control({ label, shape, isClose = false, onPress }: { label: string; shape: string; isClose?: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [isHovered, setHovered] = useState(false);
  return (
    // Not among the tab stops, like the buttons Windows draws: the keyboard has Alt+F4 and Win with the arrows.
    <Pressable accessibilityRole="button" accessibilityLabel={label} tabIndex={-1} onPress={onPress} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)} style={[styles.control, isHovered && (isClose ? styles.close : styles.hovered), PLAIN]}>
      <Svg width={11} height={11} viewBox="0 0 11 11" fill="none">
        <Path d={shape} stroke={isHovered && isClose ? '#FFFFFF' : colors.text} strokeWidth={1} />
      </Svg>
    </Pressable>
  );
}

const useStyles = themedStyles((c) => ({
  bar: { flexDirection: 'row', height: TITLE_BAR_HEIGHT, backgroundColor: c.background },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 12 },
  control: { width: 46, alignItems: 'center', justifyContent: 'center' },
  hovered: { backgroundColor: c.secondary },
  close: { backgroundColor: CLOSE_RED },
}));
