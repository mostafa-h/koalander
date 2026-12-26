import { useWindowDimensions } from 'react-native';

import { TITLE_BAR_HEIGHT } from '@/components/common/TitleBar';
import { useIsWide } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Of the calendar's side of a wide window. */
export const WIDEST_SIDE = 540;

/** The width there is for the days, and how high a week usually is. */
export function useCalendarSpace() {
  const isWide = useIsWide();
  const window = useWindowDimensions();
  const height = window.height - TITLE_BAR_HEIGHT;
  const isShort = height < 780;
  const isTiny = height < 700;
  const width = isWide ? Math.min(window.width / 2, WIDEST_SIDE) - 2 * space.xxl - 1 : window.width - 2 * space.lg;
  return { isWide, isShort, isTiny, width, row: isWide ? 62 : isTiny ? 42 : isShort ? 46 : 50 };
}
