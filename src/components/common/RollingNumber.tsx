import { useEffect, useState } from 'react';
import { View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { TextVariant } from '@/theme/tokens';

import { AppText } from './AppText';

interface Props {
  value: number;
  /** The value in the digits of the language. */
  text: string;
  height: number;
  variant?: TextVariant;
  color?: 'text' | 'muted';
  style?: StyleProp<TextStyle>;
  maxFontSizeMultiplier?: number;
}

interface Shown {
  value: number;
  text: string;
  before?: { value: number; text: string };
  turn: number;
}

/** A number that rolls when it changes: a larger one comes from below and pushes the old one up, a smaller one the other way. */
export function RollingNumber({ value, text, height, ...look }: Props) {
  const [shown, setShown] = useState<Shown>({ value, text, turn: 0 });
  if (shown.text !== text) setShown({ value, text, before: shown, turn: shown.turn + 1 });
  // A new roll starts from its own beginning, so a quick change never shows the end first.
  return <Roll key={shown.turn} shown={shown} height={height} {...look} />;
}

function Roll({ shown: { value, text, before }, height, ...look }: Omit<Props, 'value' | 'text'> & { shown: Shown }) {
  const way = before && before.value > value ? -1 : 1;
  const progress = useSharedValue(before ? 0 : 1);
  useEffect(() => {
    progress.set(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }));
  }, [progress]);
  const coming = useAnimatedStyle(() => ({ transform: [{ translateY: way * (1 - progress.get()) * height }] }));
  const going = useAnimatedStyle(() => ({ transform: [{ translateY: -way * progress.get() * height }] }));
  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={coming}>
        <AppText numberOfLines={1} {...look}>{text}</AppText>
      </Animated.View>
      {before && (
        <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', top: 0, start: 0 }, going]}>
          <AppText numberOfLines={1} {...look}>{before.text}</AppText>
        </Animated.View>
      )}
    </View>
  );
}
