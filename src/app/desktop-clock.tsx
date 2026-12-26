import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { ClockDigits } from '@/components/clock/ClockDigits';
import { TimeFace } from '@/components/clock/TimeFace';
import { SettingsContext, useSettings } from '@/features/app/AppProvider';
import { CLOCK_RATIO, CLOCK_SCALE, clockFace } from '@/features/clock/clockFace';
import { clockCard } from '@/features/clock/dayInk';
import { usePreferences } from '@/features/settings/usePreferences';
import { LanguageProvider, useLanguage } from '@/i18n/LanguageProvider';
import { followSettings } from '@/services/desktopClock';
import { DEFAULT_SETTINGS, type Settings, type Surface } from '@/types/settings';
import { useMinute } from '@/utils/useMinute';

/** As strong as on Android: see Backdrop.kt. */
const STRENGTH: Record<Surface, number> = { solid: 1, frost: 0.55, glass: 0.3, clear: 0 };
const PADDING = 12;

/** The page of the small window on the Windows desktop. It never opens the database, which allows one window only. */
export default function DesktopClock() {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => followSettings((shared) => setSettings({ ...DEFAULT_SETTINGS, ...shared })), []);
  if (!settings) return null;
  return (
    <SettingsContext.Provider value={settings}>
      <LanguageProvider preference={settings.language}>
        <Clock />
      </LanguageProvider>
    </SettingsContext.Provider>
  );
}

function Clock() {
  const { clockStyle, clockSize, clockFont, clockColor, clockDotColor, clockSurface, clockBackground } = useSettings();
  const { isRTL } = useLanguage();
  const { hour24 } = usePreferences();
  const { width, height } = useWindowDimensions();
  const now = new Date(useMinute());
  const hour = hour24 ? now.getHours() : now.getHours() % 12 || 12;
  const room = Math.min(height - 2 * PADDING, (width - 2 * PADDING) / CLOCK_RATIO[clockStyle]);
  const look = { digits: String(hour * 100 + now.getMinutes()).padStart(4, '0'), font: clockFace(clockFont, isRTL), height: Math.max(1, room * CLOCK_SCALE[clockSize]), color: clockColor, dotColor: clockDotColor };
  return (
    // Tauri moves the window when this is dragged.
    <View testID="desktop-clock" {...{ dataSet: { tauriDragRegion: 'deep' } }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 24, backgroundColor: clockCard(clockSurface, clockBackground, clockColor), opacity: STRENGTH[clockSurface] }} />
      {clockStyle === 'stacked' ? <ClockDigits {...look} /> : <TimeFace style={clockStyle} {...look} />}
    </View>
  );
}
