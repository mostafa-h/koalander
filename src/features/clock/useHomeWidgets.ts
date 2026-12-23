import { useEffect } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { configureWidgets } from '@/services/homeWidgets';

import { clockFace } from './clockFace';
import { dayInk } from './dayInk';

/** Tells the home screen widgets about the language, calendar and colors in use. */
export function useHomeWidgets(): void {
  const { clockFont, clockColor, clockDotColor, daySurface: surface, dayBackground, dayText, dayRing: ring, dayToEdge: toEdge } = useApp().settings;
  const { calendar } = usePreferences();
  const { id, isRTL, months, weekdays } = useLanguage();
  useEffect(() => {
    configureWidgets({ calendar: calendar.id, language: id, months: months[calendar.id], weekdays, clockFace: clockFace(clockFont, isRTL), clockColor, dotColor: clockDotColor, day: { surface, background: dayBackground, text: dayInk(surface, dayBackground, dayText), ring, toEdge } });
  }, [calendar, id, isRTL, months, weekdays, clockFont, clockColor, clockDotColor, surface, dayBackground, dayText, ring, toEdge]);
}
