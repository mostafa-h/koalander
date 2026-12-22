import { useEffect } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { configureWidgets } from '@/services/homeWidgets';

/** Tells the home screen widgets about the language, calendar and colors in use. */
export function useHomeWidgets(): void {
  const { clockColor, clockDotColor } = useApp().settings;
  const { calendar } = usePreferences();
  const { id, months, weekdays } = useLanguage();
  useEffect(() => {
    configureWidgets({ calendar: calendar.id, language: id, months: months[calendar.id], weekdays, clockColor, dotColor: clockDotColor });
  }, [calendar, id, months, weekdays, clockColor, clockDotColor]);
}
