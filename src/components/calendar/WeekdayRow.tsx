import { View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import { space } from '@/theme/tokens';
import type { WeekStart } from '@/types/settings';
import { weekFromIndex } from '@/utils/calendar';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

export function WeekdayRow({ weekStart }: { weekStart: WeekStart }) {
  const { narrowWeekdays } = useLanguage();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: space.sm, paddingBottom: space.md }} aria-hidden importantForAccessibility="no-hide-descendants">
      {weekFromIndex(0, weekStart).map((day) => (
        <AppText key={day} variant="caption" color="muted" maxFontSizeMultiplier={1.2} style={{ flex: 1, textAlign: 'center' }}>
          {narrowWeekdays[fromDayKey(day).getDay()]}
        </AppText>
      ))}
    </View>
  );
}
