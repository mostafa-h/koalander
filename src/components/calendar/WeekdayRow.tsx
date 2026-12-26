import { View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { space } from '@/theme/tokens';
import type { WeekStart } from '@/types/settings';
import { weekFromIndex } from '@/utils/calendar';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

export function WeekdayRow({ weekStart, column }: { weekStart: WeekStart; /** As in the measures of the days below. */ column?: number }) {
  const { narrowWeekdays } = useLanguage();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingTop: space.sm, paddingBottom: space.md }} aria-hidden importantForAccessibility="no-hide-descendants">
      {weekFromIndex(0, weekStart).map((day) => (
        <AppText key={day} variant="caption" color="muted" maxFontSizeMultiplier={1.2} style={[column === undefined ? { flex: 1 } : { width: column, flexShrink: 0 }, { textAlign: 'center' }]}>
          {narrowWeekdays[fromDayKey(day).getDay()]}
        </AppText>
      ))}
    </View>
  );
}
