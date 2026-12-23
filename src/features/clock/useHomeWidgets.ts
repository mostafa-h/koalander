import { useEffect } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { configureWidgets } from '@/services/homeWidgets';

import { CLOCK_SCALE, clockFace, DAY_SCALE, dayFace } from './clockFace';
import { clockCard, dayCard, dayInk } from './dayInk';

/** Tells the home screen widgets about the language, the calendar and the chosen look. */
export function useHomeWidgets(): void {
  const { clockFont, clockSize, clockSurface, clockBackground, clockColor, clockDotColor, dayFont, daySize, daySurface, dayBackground, dayText, dayRing, dayToEdge, daySwipes } = useApp().settings;
  const { calendar } = usePreferences();
  const { id, isRTL, months, weekdays, t } = useLanguage();
  useEffect(() => {
    configureWidgets({
      calendar: calendar.id,
      language: id,
      months: months[calendar.id],
      weekdays,
      today: t.today,
      clockFace: clockFace(clockFont, isRTL),
      clockSize: CLOCK_SCALE[clockSize],
      clockSurface,
      clockBackground: clockCard(clockSurface, clockBackground, clockColor),
      clockColor,
      dotColor: clockDotColor,
      day: {
        face: dayFace(dayFont, isRTL),
        size: DAY_SCALE[daySize],
        swipes: daySwipes,
        surface: daySurface,
        background: dayCard(daySurface, dayBackground, dayText),
        text: dayInk(daySurface, dayBackground, dayText),
        ring: dayRing,
        toEdge: dayToEdge,
      },
    });
  }, [calendar, id, isRTL, months, weekdays, t, clockFont, clockSize, clockSurface, clockBackground, clockColor, clockDotColor, dayFont, daySize, daySurface, dayBackground, dayText, dayRing, dayToEdge, daySwipes]);
}
