import { useApp } from '@/features/app/AppProvider';
import type { DayShape } from '@/types/settings';

/** The radius of the corners as a part of the height. */
export const CORNERS: Record<DayShape, number> = { circle: 0.5, softest: 0.36, soft: 0.24, slight: 0.12, square: 0 };

/** The radius for a shape this high that goes along with the days of the calendar. */
export function useCorner(): (height: number) => number {
  const { dayShape } = useApp().settings;
  return (height) => height * CORNERS[dayShape];
}
