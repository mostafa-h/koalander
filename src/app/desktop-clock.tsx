import { useWindowDimensions } from 'react-native';

import { ClockDigits } from '@/components/clock/ClockDigits';
import { DesktopCard, DesktopPage } from '@/components/clock/DesktopFrame';
import { TimeFace } from '@/components/clock/TimeFace';
import { useSettings } from '@/features/app/AppProvider';
import { CLOCK_RATIO, CLOCK_SCALE, clockFace } from '@/features/clock/clockFace';
import { clockCard } from '@/features/clock/dayInk';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useMinute } from '@/utils/useMinute';

const PADDING = 12;

/** The clock on the Windows desktop. */
export default function DesktopClock() {
  return (
    <DesktopPage languageOf={(settings) => settings.clockLanguage}>
      <Clock />
    </DesktopPage>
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
    <DesktopCard testID="desktop-clock" surface={clockSurface} color={clockCard(clockSurface, clockBackground, clockColor)}>
      {clockStyle === 'stacked' ? <ClockDigits {...look} /> : <TimeFace style={clockStyle} {...look} />}
    </DesktopCard>
  );
}
