import { View } from 'react-native';

import { shadeOf } from '@/features/appearance/dayFill';
import { useCorner } from '@/features/appearance/dayShape';
import { useTheme } from '@/theme/ThemeProvider';
import type { Gradient } from '@/types/settings';

const DAYS = Array.from({ length: 25 }, (_, i) => i + 1);
const TODAY = 13;
const SIZE = 12;

/** A tiny month in its colors, with today in the middle. */
export function GradientSample({ fill }: { fill: Gradient }) {
  const { colors } = useTheme();
  const corner = useCorner();
  return (
    <View style={{ width: 5 * SIZE + 4 * 3, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
      {DAYS.map((day) => <View key={day} style={{ width: SIZE, height: SIZE, borderRadius: corner(SIZE), backgroundColor: shadeOf(fill, colors, day, TODAY, DAYS.length) ?? colors.accent }} />)}
    </View>
  );
}
