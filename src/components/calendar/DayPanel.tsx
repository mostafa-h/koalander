import { X } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useBack } from '@/features/app/useBack';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import type { DayPlace } from '@/types/settings';
import { formatDay } from '@/utils/calendarSystem';

import { AppText } from '../common/AppText';
import { IconButton } from '../common/Button';

interface Props {
  /** Null while no day is chosen. */
  day: DayKey | null;
  place: DayPlace;
  isWide: boolean;
  /** Where the circle of the day is, from 0 at the left to 1 at the right. */
  from: number;
  /** Left out when the day is always shown. */
  onClose?: () => void;
  children: (day: DayKey) => ReactNode;
}

const LEAVE = { duration: 150, easing: Easing.in(Easing.cubic), reduceMotion: ReduceMotion.System };
const ENTER = {
  // Swells a little over its size, like the circles of the calendar.
  bubble: { duration: 340, easing: Easing.out(Easing.back(1.3)), reduceMotion: ReduceMotion.System },
  layer: { duration: 300, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System },
  plain: { duration: 260, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System },
} as const;
/** A layer pulled down this far, or this fast, goes away. */
const FAR = 80;
const FAST = 600;

/** Brings the chosen day into view. Another day waits until the one before has left. */
export function DayPanel({ day, place, isWide, from, onClose, children }: Props) {
  const [shown, setShown] = useState(day);
  if (shown === null && day !== null) setShown(day);
  const progress = useSharedValue(day === null ? 0 : 1);
  useEffect(() => {
    if (day !== null && day === shown) progress.set(withTiming(1, ENTER[place]));
    else if (shown !== null) {
      progress.set(
        withTiming(0, LEAVE, (isDone) => {
          if (isDone) scheduleOnRN(setShown, day);
        }),
      );
    }
  }, [day, shown, place, progress]);
  useBack(day !== null && onClose !== undefined, () => onClose?.());

  if (shown === null) return null;
  const Look = place === 'layer' && !isWide ? Layer : place === 'plain' ? Plain : Bubble;
  return <Look day={shown} progress={progress} from={from} isWide={isWide} isRising={place === 'layer'} onClose={onClose}>{children(shown)}</Look>;
}

interface LookProps {
  day: DayKey;
  progress: SharedValue<number>;
  from: number;
  isWide: boolean;
  isRising: boolean;
  onClose?: () => void;
  children: ReactNode;
}

function Plain({ progress, isWide, children }: LookProps) {
  const styles = useStyles();
  const look = useAnimatedStyle(() => ({ opacity: progress.get(), transform: [{ translateY: (1 - progress.get()) * 18 }] }));
  return (
    <Animated.View style={[styles.fill, look]}>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.content, isWide && styles.wide]}>{children}</ScrollView>
    </Animated.View>
  );
}

/** A card that grows out of the circle of the day, or rises where a wide window has no need for a layer. */
function Bubble({ day, progress, from, isWide, isRising, onClose, children }: LookProps) {
  const styles = useStyles();
  const look = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, progress.get() * 2.5)),
    transform: isRising ? [{ translateY: (1 - progress.get()) * 120 }] : [{ scale: Math.max(0, progress.get()) }],
  }));
  return (
    <View style={[styles.around, isWide && styles.aroundWide]} pointerEvents="box-none">
      <Animated.View style={[styles.bubble, isWide && styles.bubbleWide, { transformOrigin: isWide ? ['0%', '100%', 0] : [`${from * 100}%`, '100%', 0] }, look]}>
        <Head day={day} onClose={onClose} />
        <ScrollView style={styles.shrink} contentContainerStyle={styles.inside}>{children}</ScrollView>
      </Animated.View>
    </View>
  );
}

/** Comes over the calendar from the bottom edge. */
function Layer({ day, progress, onClose, children }: LookProps) {
  const styles = useStyles();
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const name = useDayName(day);
  const most = height * 0.78;
  const scrim = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const look = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.get()) * most }] }));
  const pull = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((event) => progress.set(1 - Math.max(0, event.translationY) / most))
    .onEnd((event) => {
      if (onClose && (event.translationY > FAR || event.velocityY > FAST)) scheduleOnRN(onClose);
      else progress.set(withTiming(1, ENTER.layer));
    });
  return (
    <View style={styles.over}>
      <Animated.View style={[styles.over, styles.scrim, scrim]}>
        <Pressable accessibilityLabel={t.close} tabIndex={-1} onPress={onClose} style={styles.fill} />
      </Animated.View>
      <Animated.View role="dialog" aria-modal aria-label={name} style={[styles.layer, { minHeight: height * 0.4, maxHeight: most, paddingBottom: insets.bottom }, look]}>
        <GestureDetector gesture={pull}>
          <View>
            <View style={styles.handle} />
            <Head day={day} onClose={onClose} />
          </View>
        </GestureDetector>
        <ScrollView style={styles.shrink} contentContainerStyle={styles.inside}>{children}</ScrollView>
      </Animated.View>
    </View>
  );
}

function useDayName(day: DayKey): string {
  const language = useLanguage();
  const { calendar } = usePreferences();
  return formatDay(day, calendar, language, { weekday: 'long' });
}

function Head({ day, onClose }: { day: DayKey; onClose?: () => void }) {
  const styles = useStyles();
  const { t } = useLanguage();
  const name = useDayName(day);
  return (
    <View style={styles.head}>
      <AppText variant="label" color="muted" numberOfLines={1} style={styles.fill}>{name}</AppText>
      {onClose && <IconButton icon={X} label={t.close} tone="muted" onPress={onClose} />}
    </View>
  );
}

const CORNER = 28;

const useStyles = themedStyles((c) => ({
  fill: { flex: 1 },
  shrink: { flexGrow: 0, flexShrink: 1 },
  content: { flexGrow: 1, paddingHorizontal: space.lg, paddingBottom: space.md },
  wide: { padding: space.xxl, maxWidth: 680 },
  around: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: space.sm, paddingVertical: space.xs },
  aroundWide: { justifyContent: 'center', padding: space.xxl },
  bubble: { flexShrink: 1, backgroundColor: c.surface, borderRadius: CORNER, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
  bubbleWide: { width: '100%', maxWidth: 620 },
  inside: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingStart: space.lg, paddingEnd: space.xs },
  over: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  scrim: { backgroundColor: c.scrim },
  layer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 40, height: 5, marginTop: space.sm, borderRadius: radius.pill, backgroundColor: c.border },
}));
