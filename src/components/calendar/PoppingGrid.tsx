import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, type ComponentProps } from 'react';
import { Easing, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { useApp } from '@/features/app/AppProvider';
import { popsLast } from '@/features/calendar/pops';
import { playPops } from '@/services/popSound';

import { DayGrid } from './DayGrid';

/** As long as a page takes to slide out of view. */
const LEAVE_MS = 300;

/** A page of days. Until it is the one shown its circles are small seeds, which then pop up one after another. */
export function PoppingGrid({ isShown, ...grid }: Omit<ComponentProps<typeof DayGrid>, 'pop'> & { isShown: boolean }) {
  const isStill = useReducedMotion();
  const isFocused = useIsFocused();
  const { popSound, sound } = useApp().settings;
  const count = grid.days.length;
  const end = popsLast(count);
  const pop = useSharedValue(isStill ? end : 0);

  const show = useEffectEvent(() => {
    // Behind another screen nobody would see where the sound comes from.
    if (isStill || !isFocused) {
      pop.set(end);
      return;
    }
    pop.set(0);
    pop.set(withTiming(end, { duration: end, easing: Easing.linear }));
    if (popSound) playPops(sound, count > 7);
  });
  useEffect(() => {
    if (isShown) show();
    else if (!isStill) pop.set(withDelay(LEAVE_MS, withTiming(0, { duration: 0 })));
  }, [isShown, isStill, pop]);

  return <DayGrid {...grid} pop={pop} />;
}
