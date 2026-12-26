import { useEffect, useState } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';

import { DayDial } from '@/components/clock/DayDial';
import { DayFaceView } from '@/components/clock/DayFaces';
import { DesktopCard, DesktopPage } from '@/components/clock/DesktopFrame';
import { useSettings } from '@/features/app/AppProvider';
import { DAY_FIT, DAY_SCALE } from '@/features/clock/clockFace';
import { dayCard, dayInk } from '@/features/clock/dayInk';
import { followPlans, type SharedPlans } from '@/services/desktopWidgets';
import { accentOnCard, findScheme } from '@/theme/palettes';
import type { DayKey } from '@/types/event';
import { useMinute } from '@/utils/useMinute';
import { useToday } from '@/utils/useToday';

const PADDING = 12;
/** As in the widget's colors.xml. */
const LIGHT = { card: '#F0F0F0', ink: '#2B2B2B' };
const DARK = { card: '#1F1F1E', ink: '#F0EEEA' };

/** The date on the Windows desktop. */
export default function DesktopDate() {
  return (
    <DesktopPage languageOf={(settings) => settings.dayLanguage}>
      <Day />
    </DesktopPage>
  );
}

function Day() {
  const { dayStyle, daySize, dayFont, daySurface, dayBackground, dayText, dayRing, scheme, ownSchemes } = useSettings();
  const { width, height } = useWindowDimensions();
  const usual = useColorScheme() === 'dark' ? DARK : LIGHT;
  const today = useToday();
  const now = useMinute();
  const [plans, setPlans] = useState<SharedPlans>({});
  useEffect(() => followPlans(setPlans), []);
  const planned = (day: DayKey) => plans[day] ?? [];
  const plansOf = (day: DayKey) => planned(day).filter(({ ends }) => ends === null || ends > now || day !== today);
  const card = dayCard(daySurface, dayBackground, dayText) ?? usual.card;
  const ink = dayInk(daySurface, dayBackground, dayText) ?? usual.ink;
  return (
    <DesktopCard testID="desktop-date" surface={daySurface} color={card}>
      {dayStyle === 'dial' ? (
        <DayDial day={today} width={width} height={height} font={dayFont} size={DAY_SCALE[daySize]} ink={ink} isInkChosen={dayInk(daySurface, dayBackground, dayText) !== null} ring={dayRing} plans={plansOf(today)} />
      ) : (
        <DayFaceView style={dayStyle} day={today} width={Math.max(20, width - 2 * PADDING)} height={Math.max(20, height - 2 * PADDING)} font={dayFont} size={DAY_FIT[daySize]} ink={ink} accent={dayRing ?? accentOnCard(findScheme(scheme, ownSchemes).accent)} behind={card} plansOf={plansOf} isDone={planned(today).length > 0} />
      )}
    </DesktopCard>
  );
}
