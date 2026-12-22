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
  isPast: boolean;
  isOutside: boolean;
  isFocusable: boolean;
  /** One entry per event; null for an event without a category. */
  marks: (CategoryColor | null)[];
  onPress: (day: DayKey) => void;
  onLongPress?: (day: DayKey) => void;
}

const MAX_DOTS = 3;
/** Room under each circle for event marks. */
const MARK_SPACE = 10;

export const DayCell = memo(function DayCell({ day, height, isSelected, isToday, isPast, isOutside, isFocusable, marks, onPress, onLongPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const date = fromDayKey(day);
  const size = height - MARK_SPACE;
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
      <View style={[styles.circle, { width: size, height: size }, isOutside ? styles.outside : isPast ? styles.past : styles.future, isToday && styles.today, isSelected && styles.selected]}>
        <AppText
          variant="small"
          maxFontSizeMultiplier={1.2}
          color={isSelected ? 'onAccent' : isOutside ? 'muted' : isPast ? 'onPrimary' : 'text'}
          style={(isToday || isSelected) && styles.strong}
        >
          {date.getDate()}
        </AppText>
      </View>
      <View style={styles.dots}>
        {marks.slice(0, MAX_DOTS).map((color, i) => (
          <View key={i} style={[styles.dot, { backgroundColor: color ? colors.category[color] : colors.muted }]} />
        ))}
      </View>
    </Pressable>
  );
});

const useStyles = themedStyles((c) => ({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  circle: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  past: { backgroundColor: c.primary },
  future: { backgroundColor: c.secondary },
  outside: { borderColor: c.border },
  today: { borderWidth: 2, borderColor: c.accent },
  selected: { backgroundColor: c.accent, borderColor: c.accent },
  strong: { fontFamily: font.semibold },
  pressed: { opacity: 0.5 },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 3 },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
}));
