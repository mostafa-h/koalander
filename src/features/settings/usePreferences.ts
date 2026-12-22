import { useApp } from '@/features/app/AppProvider';
import { useDeviceLocale, type DeviceLocale } from '@/services/deviceLocale';

/** The clock and week start to use, after applying the person's own choices. */
export function usePreferences(): DeviceLocale {
  const { settings } = useApp();
  const device = useDeviceLocale();
  return { hour24: device.hour24, weekStart: settings.weekStart ?? device.weekStart };
}
