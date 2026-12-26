import { memo } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { popScale } from '@/features/calendar/pops';
import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { font, radius } from '@/theme/tokens';
import type { CategoryColor, DayKey } from '@/types/event';

import { AppText } from '../common/AppText';

interface Props {
  day: DayKey;
  number: number;
  /** The full date, read aloud. */
  name: string;
  height: number;
  corner: number;
  isSelected: boolean;
  isToday: boolean;
  isPast: boolean;
  isOutside: boolean;
  isFocusable: boolean;
  /** One entry per event; null for an event without a category. */
  marks: (CategoryColor | null)[];
  /** Names of the day's occasions, joined. Empty when there are none. */
  occasions: string;
  pop?: SharedValue<number>;
  /** When it is this day's turn to pop up. */
  turnMs: number;
  onPress: (day: DayKey) => void;
  onLongPress?: (day: DayKey) => void;
}

const MAX_DOTS = 3;
/** Room under each circle for event marks. */
export const MARK_SPACE = 10;

export const DayCell = memo(function DayCell({ day, number, name, height, corner, isSelected, isToday, isPast, isOutside, isFocusable, marks, occasions, pop, turnMs, onPress, onLongPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t, digits, listSeparator } = useLanguage();
  const size = height - MARK_SPACE;
  const popping = useAnimatedStyle(() => ({ transform: [{ scale: pop ? popScale(pop.get() - turnMs) : 1 }] }));
  const count = marks.length === 0 ? t.noEvents : t.events(digits(marks.length), marks.length === 1);
  return (
    <Pressable
      testID={isOutside ? undefined : `day-${day}`}
      accessibilityRole="button"
      accessibilityLabel={[name, isToday && t.todayInList, occasions, count].filter(Boolean).join(listSeparator)}
      aria-selected={isSelected}
      tabIndex={isFocusable ? 0 : -1}
      onPress={() => onPress(day)}
      onLongPress={onLongPress && (() => onLongPress(day))}
      style={({ pressed }) => [styles.cell, { height }, pressed && styles.pressed]}
    >
      <Animated.View style={[styles.content, popping]}>
        <View style={[styles.circle, { width: size, height: size, borderRadius: corner }, isOutside ? styles.outside : isPast ? styles.past : styles.future, isToday && styles.today, isSelected && styles.selected]}>
          <AppText
            variant="small"
            maxFontSizeMultiplier={1.2}
            color={isSelected ? 'onAccent' : isOutside ? 'muted' : isPast ? 'onPrimary' : 'text'}
            style={(isToday || isSelected) && styles.strong}
          >
            {digits(number)}
          </AppText>
        </View>
        <View style={styles.dots}>
          {occasions !== '' && <View style={[styles.dot, styles.occasion]} />}
          {marks.slice(0, occasions === '' ? MAX_DOTS : MAX_DOTS - 1).map((color, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: color ? colors.category[color] : colors.muted }]} />
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
});

const useStyles = themedStyles((c) => ({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  past: { backgroundColor: c.primary },
  future: { backgroundColor: c.secondary },
  outside: { borderColor: c.border },
  today: { borderWidth: 2, borderColor: c.accentInk },
  selected: { backgroundColor: c.accent, borderColor: c.accent },
  strong: { fontFamily: font.semibold },
  pressed: { opacity: 0.5 },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 3 },
  occasion: { backgroundColor: c.accentInk },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
}));
