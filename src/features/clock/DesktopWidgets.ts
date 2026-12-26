import { useEffect } from 'react';

import { useSettings } from '@/features/app/AppProvider';
import { resolveLanguage } from '@/i18n/LanguageProvider';
import { hasDesktop, isOnDesktop, sharePlans, shareSettings, showOnDesktop } from '@/services/desktopWidgets';

import { useWidgetPlans } from './useWidgetPlans';

/** Opens the widgets that were on the Windows desktop before, and keeps their look and plans up to date. */
export function DesktopWidgets(): null {
  const settings = useSettings();
  const plans = useWidgetPlans(resolveLanguage(settings.dayLanguage ?? settings.language));
  useEffect(() => {
    if (hasDesktop) shareSettings(settings);
  }, [settings]);
  useEffect(() => {
    if (hasDesktop && plans) sharePlans(plans);
  }, [plans]);
  useEffect(() => {
    if (!hasDesktop) return;
    for (const widget of ['clock', 'date'] as const) if (isOnDesktop(widget)) showOnDesktop(widget, true);
  }, []);
  return null;
}
