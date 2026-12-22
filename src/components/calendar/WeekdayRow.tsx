import { format } from 'date-fns';
import { View } from 'react-native';

import type { WeekStart } from '@/types/settings';
import { weekFromIndex } from '@/utils/calendar';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

export function WeekdayRow({ weekStart }: { weekStart: WeekStart }) {
  return (
    <View style={{ flexDirection: 'row', height: 24, alignItems: 'center' }} aria-hidden importantForAccessibility="no-hide-descendants">
      {weekFromIndex(0, weekStart).map((day) => (
        <AppText key={day} variant="caption" color="muted" maxFontSizeMultiplier={1.2} style={{ flex: 1, textAlign: 'center' }}>
          {format(fromDayKey(day), 'EEEEE')}
        </AppText>
      ))}
    </View>
  );
}
