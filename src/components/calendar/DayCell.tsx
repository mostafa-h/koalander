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
  size: number;
  height: number;
  /** Left out when the days share the width. */
  width?: number;
  corner: number;
  isSelected: boolean;
  isToday: boolean;
  isPast: boolean;
  /** Its color in a gradient, and that of what is written on it. */
  shade?: string;
  onShade?: string;
  /** Today, while no day is chosen in a gradient. */
  isFilled: boolean;
  /** Has the color of the chosen day, but the days around it look alike. */
  isOutlined: boolean;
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
/** What the marks take up below a circle. */
const MARKS = 8;
/** Circles smaller than this need smaller numbers. */
const ROOMY = 30;

export const DayCell = memo(function DayCell({ day, number, name, size, height, width, corner, isSelected, isToday, isPast, shade, onShade, isFilled, isOutlined, isOutside, isFocusable, marks, occasions, pop, turnMs, onPress, onLongPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t, digits, listSeparator } = useLanguage();
  // Where the days are close together, the marks are on them, in a color that can be seen there.
  const isInside = height - size < MARKS;
  const onTop = isSelected || isFilled ? colors.onAccent : onShade !== undefined ? onShade : isPast && !isOutside ? colors.onPrimary : null;
  const inside = isInside ? onTop : null;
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
      style={({ pressed }) => [styles.cell, width === undefined ? styles.shared : { width }, { height }, pressed && styles.pressed]}
    >
      <Animated.View style={[styles.content, popping]}>
        <View style={[styles.circle, { width: size, height: size, borderRadius: corner }, isOutside ? styles.outside : isPast ? styles.past : styles.future, shade !== undefined && { backgroundColor: shade }, isToday && styles.today, (isSelected || isFilled) && styles.selected, isOutlined && styles.outlined]}>
          <AppText
            variant="small"
            maxFontSizeMultiplier={1.2}
            color={isSelected || isFilled ? 'onAccent' : isOutside ? 'muted' : isPast ? 'onPrimary' : 'text'}
            style={[(isToday || isSelected) && styles.strong, onShade !== undefined && !isSelected && { color: onShade }, size < ROOMY && { fontSize: size * 0.43, lineHeight: size * 0.6 }]}
          >
            {digits(number)}
          </AppText>
        </View>
        <View style={[styles.dots, isInside && [styles.inside, { bottom: size * 0.1 }]]}>
          {occasions !== '' && <View style={[styles.dot, styles.occasion, inside !== null && { backgroundColor: inside }]} />}
          {marks.slice(0, occasions === '' ? MAX_DOTS : MAX_DOTS - 1).map((color, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: inside ?? (color ? colors.category[color] : colors.muted) }]} />
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
});

const useStyles = themedStyles((c) => ({
  shared: { flex: 1 },
  cell: { flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  past: { backgroundColor: c.primary },
  future: { backgroundColor: c.secondary },
  outside: { borderColor: c.border },
  today: { borderWidth: 2, borderColor: c.accentInk },
  selected: { backgroundColor: c.accent, borderColor: c.accent },
  outlined: { borderWidth: 2, borderColor: c.text },
  strong: { fontFamily: font.semibold },
  pressed: { opacity: 0.5 },
  dots: { flexDirection: 'row', gap: 3, height: 5, marginTop: 3 },
  inside: { position: 'absolute', marginTop: 0 },
  occasion: { backgroundColor: c.accentInk },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
}));
