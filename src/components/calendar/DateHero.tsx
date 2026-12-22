import { format } from 'date-fns';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { themedStyles } from '@/theme/ThemeProvider';
import { font, space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import { fromDayKey } from '@/utils/days';

import { AppText } from '../common/AppText';

interface Props {
  day: DayKey;
  isToday: boolean;
  numeralSize: number;
  actions: ReactNode;
}

/** The chosen date, set very large. */
export function DateHero({ day, isToday, numeralSize, actions }: Props) {
  const styles = useStyles();
  const date = fromDayKey(day);
  return (
    <View>
      <View style={styles.actions}>{actions}</View>
      <View accessible accessibilityRole="header" accessibilityLabel={`${isToday ? 'Today, ' : ''}${format(date, 'EEEE, d MMMM yyyy')}`} accessibilityLiveRegion="polite">
        <Animated.View key={day} entering={FadeIn.duration(160).reduceMotion(ReduceMotion.System)}>
          <AppText maxFontSizeMultiplier={1} style={[styles.numeral, { fontSize: numeralSize, lineHeight: numeralSize, letterSpacing: -numeralSize * 0.035 }]}>{date.getDate()}</AppText>
        </Animated.View>
        <View style={styles.names}>
          <View style={styles.month}>
            <AppText variant="title" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.caps}>{format(date, 'MMMM')}</AppText>
            <AppText variant="light" color="muted" maxFontSizeMultiplier={1.2}>{format(date, 'yyyy')}</AppText>
          </View>
          <AppText variant="title" color="muted" maxFontSizeMultiplier={1.2}>{format(date, 'EEE')}</AppText>
        </View>
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  actions: { position: 'absolute', top: 0, right: -space.sm, zIndex: 1, flexDirection: 'row', alignItems: 'center' },
  numeral: { fontFamily: font.heading, color: c.accent, includeFontPadding: false, marginLeft: -4 },
  names: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md, marginTop: space.xs },
  month: { flexShrink: 1 },
  caps: { textTransform: 'uppercase' },
}));
