import { useEffect } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { usePreferences } from '@/features/settings/usePreferences';
import { resolveLanguage } from '@/i18n/LanguageProvider';
import { configureWidgets, type WidgetConfig } from '@/services/homeWidgets';
import { accentOnCard, findScheme } from '@/theme/palettes';

import { CLOCK_SCALE, clockFace, DAY_FIT, DAY_SCALE, dayFace, hasPages } from './clockFace';
import { clockCard, dayCard, dayInk } from './dayInk';
import { useWidgetPlans } from './useWidgetPlans';

/** Tells the home screen widgets about the language, the calendar, the chosen look and, if wanted, the plans. */
export function useHomeWidgets(): void {
  const { settings } = useApp();
  const clock = usePreferences(settings.clockCalendar);
  const { calendar, weekStart } = usePreferences(settings.dayCalendar);
  const clockLanguage = resolveLanguage(settings.clockLanguage ?? settings.language);
  const language = resolveLanguage(settings.dayLanguage ?? settings.language);
  const { id, isRTL, months, weekdays, narrowWeekdays, t } = language;
  const plans = useWidgetPlans(language);
  const config: WidgetConfig | null = plans && {
    calendar: calendar.id,
    clockCalendar: clock.calendar.id,
    clockWeekStart: clock.weekStart,
    language: id,
    months: months[calendar.id],
    weekdays,
    today: t.today,
    clockFace: clockFace(settings.clockFont, clockLanguage.isRTL),
    clockSize: CLOCK_SCALE[settings.clockSize],
    clockSurface: settings.clockSurface,
    clockBackground: clockCard(settings.clockSurface, settings.clockBackground, settings.clockColor),
    clockColor: settings.clockColor,
    dotColor: settings.clockDotColor,
    clockStyle: settings.clockStyle,
    words: { narrowWeekdays, otherMonths: months[calendar.id === 'shamsi' ? 'gregorian' : 'shamsi'], weekStart, nothingPlanned: t.nothingPlanned, allDone: t.allDone, more: t.more, daysLeft: t.daysLeft },
    clockWords: { language: clockLanguage.id, months: clockLanguage.months[clock.calendar.id], weekdays: clockLanguage.weekdays, narrowWeekdays: clockLanguage.narrowWeekdays },
    plans,
    day: {
      style: settings.dayStyle,
      face: dayFace(settings.dayFont, isRTL),
      size: settings.dayStyle === 'dial' ? DAY_SCALE[settings.daySize] : DAY_FIT[settings.daySize],
      pages: settings.daySwipes && hasPages(settings.dayStyle),
      surface: settings.daySurface,
      background: dayCard(settings.daySurface, settings.dayBackground, settings.dayText),
      text: dayInk(settings.daySurface, settings.dayBackground, settings.dayText),
      ring: settings.dayRing,
      accent: accentOnCard(findScheme(settings.scheme, settings.ownSchemes).accent),
      toEdge: settings.dayToEdge,
    },
  };
  // As text, so that the widgets are only redrawn when something in it changed.
  const json = config && JSON.stringify(config);
  useEffect(() => {
    if (json !== null) configureWidgets(json);
  }, [json]);
}
