import { useMemo } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { useEventsByDay } from '@/features/events/useEvents';
import { useOccasionsByDay } from '@/features/occasions/useOccasions';
import { usePreferences } from '@/features/settings/usePreferences';
import type { Language } from '@/i18n/language';
import type { DayKey } from '@/types/event';
import type { Settings } from '@/types/settings';
import { useToday } from '@/utils/useToday';

import { planRange, plansByDay, type WidgetPlan } from './widgetPlans';

const NONE: Record<DayKey, WidgetPlan[]> = {};

/** The agenda is nothing without them; the year has no room for them. */
export const showsPlans = ({ dayStyle, dayPlans }: Settings): boolean => dayStyle === 'agenda' || (dayPlans && dayStyle !== 'year');

/** What the date widget may show, or null until it is known. */
export function useWidgetPlans(language: Language): Record<DayKey, WidgetPlan[]> | null {
  const { settings } = useApp();
  const { hour24 } = usePreferences();
  const { from, to } = planRange(useToday());
  const { data } = useEventsByDay(from, to);
  const occasions = useOccasionsByDay(from, to, language);
  const isShown = showsPlans(settings);
  return useMemo(() => {
    if (!isShown) return NONE;
    return data ? plansByDay(data, occasions, hour24, language) : null;
  }, [isShown, data, occasions, hour24, language]);
}
