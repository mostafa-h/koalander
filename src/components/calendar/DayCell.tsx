import { format } from 'date-fns';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { font, radius } from '@/theme/tokens';
import type { CategoryColor, DayKey } from '@/types/event';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

interface Props {
  day: DayKey;
  height: number;
  isSelected: boolean;
  isToday: boolean;
  isOutside: boolean;
  isFocusable: boolean;
  /** One entry per event; null for an event without a category. */
  marks: (CategoryColor | null)[];
  onPress: (day: DayKey) => void;
  onLongPress?: (day: DayKey) => void;
}

const MAX_DOTS = 3;

export const DayCell = memo(function DayCell({ day, height, isSelected, isToday, isOutside, isFocusable, marks, onPress, onLongPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const date = fromDayKey(day);
  const count = marks.length === 0 ? 'no events' : `${marks.length} ${marks.length === 1 ? 'event' : 'events'}`;
  return (
    <Pressable
      testID={isOutside ? undefined : `day-${day}`}
      accessibilityRole="button"
      accessibilityLabel={`${format(date, 'EEEE, d MMMM')}${isToday ? ', today' : ''}, ${count}`}
      aria-selected={isSelected}
      tabIndex={isFocusable ? 0 : -1}
      onPress={() => onPress(day)}
      onLongPress={onLongPress && (() => onLongPress(day))}
      style={({ pressed }) => [styles.cell, { height }, pressed && styles.pressed]}
    >
      <View style={[styles.number, isToday && styles.today, isSelected && styles.selected]}>
        <AppText
          variant="label"
          maxFontSizeMultiplier={1.2}
          color={isSelected ? 'onPrimary' : isToday ? 'primary' : isOutside ? 'muted' : 'text'}
          style={[(isToday || isSelected) && styles.strong, isOutside && !isSelected && styles.outside]}
        >
          {date.getDate()}
        </AppText>
      </View>
      <View style={styles.dots}>
        {marks.slice(0, MAX_DOTS).map((color, i) => (
          <View key={i} style={[styles.dot, { backgroundColor: color ? colors.category[color] : colors.muted }, isOutside && styles.outside]} />
        ))}
      </View>
    </Pressable>
  );
});

const useStyles = themedStyles((c) => ({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  number: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: c.primary },
  selected: { backgroundColor: c.primary, borderColor: c.primary },
  strong: { fontFamily: font.semibold },
  outside: { opacity: 0.55 },
  pressed: { opacity: 0.5 },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
}));
