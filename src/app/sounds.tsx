import { Check, VolumeX } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { ModalFrame } from '@/components/common/ModalFrame';
import { useApp } from '@/features/app/AppProvider';
import { useCorner } from '@/features/appearance/dayShape';
import { popScale, popsLast, rhythmOf } from '@/features/calendar/pops';
import { useLanguage } from '@/i18n/LanguageProvider';
import { playPops } from '@/services/popSound';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { font, radius, space, TOUCH } from '@/theme/tokens';
import { SOUNDS, type Sound } from '@/types/settings';

const MONTH = 42;
const WEEK = 7;

export default function SoundsScreen() {
  const styles = useStyles();
  const { t, digits, listSeparator } = useLanguage();
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  // Counts up, so that hearing the same sound again starts the circles again.
  const [shown, setShown] = useState({ count: MONTH, turn: 0 });

  const play = (sound: Sound, count: number) => {
    playPops(sound, count === MONTH);
    setShown(({ turn }) => ({ count, turn: turn + 1 }));
  };

  const row = (sound: Sound | null, number: number, [name, about]: readonly [string, string]) => {
    const isChosen = sound === null ? !settings.popSound : settings.popSound && settings.sound === sound;
    const choose = () => {
      if (sound === null) return updateSettings({ popSound: false });
      updateSettings({ popSound: true, sound });
      play(sound, MONTH);
    };
    return (
      <View key={sound ?? 'silent'} style={styles.row}>
        <Pressable role="radio" aria-checked={isChosen} accessibilityLabel={name} onPress={choose} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
          <View style={styles.number}>{isChosen ? <Check size={26} color={colors.accentInk} strokeWidth={3} /> : sound === null ? <VolumeX size={26} color={colors.text} strokeWidth={2} /> : <AppText variant="title" maxFontSizeMultiplier={1.2}>{digits(number)}</AppText>}</View>
          <View style={styles.words}>
            <AppText style={styles.name}>{name}</AppText>
            <AppText variant="small" color="muted">{about}</AppText>
          </View>
        </Pressable>
        {sound !== null &&
          [{ count: MONTH, label: t.playMonth }, { count: WEEK, label: t.playWeek }].map(({ count, label }) => (
            <Pressable key={count} accessibilityRole="button" accessibilityLabel={`${t.play} ${name}${listSeparator}${label}`} onPress={() => play(sound, count)} style={({ pressed }) => [styles.play, count === MONTH && styles.month, pressed && styles.pressed]}>
              <AppText variant="label" color={count === MONTH ? 'onPrimary' : 'text'} maxFontSizeMultiplier={1.2}>{label}</AppText>
            </Pressable>
          ))}
      </View>
    );
  };

  return (
    <ModalFrame title={t.sound} banner={<Circles key={shown.turn} count={shown.count} isStill={shown.turn === 0} />}>
      <View role="radiogroup" aria-label={t.sound}>
        {row(null, 0, [t.silent, t.silentHelp])}
        {SOUNDS.map((sound, index) => row(sound, index + 1, t.sounds[sound]))}
      </View>
    </ModalFrame>
  );
}

const DOT = 23;

/** Pops up like the calendar does, in the same time. */
function Circles({ count, isStill }: { count: number; isStill: boolean }) {
  const styles = useStyles();
  const stays = useReducedMotion() || isStill;
  const end = popsLast(count);
  const pop = useSharedValue(stays ? end : 0);
  useEffect(() => {
    if (!stays) pop.set(withTiming(end, { duration: end, easing: Easing.linear }));
  }, [stays, end, pop]);
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.top}>
      <View style={styles.circles}>
        {Array.from({ length: count }, (_, i) => <Circle key={i} pop={pop} turnMs={i * rhythmOf(count).stagger} offset={i - (count === MONTH ? 22 : 3)} />)}
      </View>
    </View>
  );
}

function Circle({ pop, turnMs, offset }: { pop: SharedValue<number>; turnMs: number; offset: number }) {
  const styles = useStyles();
  const corner = useCorner();
  const popping = useAnimatedStyle(() => ({ transform: [{ scale: popScale(pop.get() - turnMs) }] }));
  return (
    <View style={styles.place}>
      <Animated.View style={[styles.circle, { borderRadius: corner(DOT) }, offset < 0 ? styles.past : offset === 0 ? styles.today : styles.future, popping]} />
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  top: { borderBottomWidth: 1, borderColor: c.border },
  // As tall as a month also while it shows a week, so that nothing below moves.
  circles: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', width: 7 * 30, height: 6 * 28 + 2 * space.md, paddingVertical: space.md, alignSelf: 'center' },
  place: { width: 30, height: 28, alignItems: 'center', justifyContent: 'center' },
  circle: { width: DOT, height: DOT },
  past: { backgroundColor: c.primary },
  today: { backgroundColor: c.accent },
  future: { backgroundColor: c.secondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderBottomWidth: 1, borderColor: c.border },
  choice: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, paddingVertical: space.sm },
  number: { width: 36 },
  words: { flex: 1 },
  name: { fontFamily: font.semibold },
  play: { minHeight: TOUCH, paddingHorizontal: space.md, borderRadius: radius.pill, borderWidth: 1, borderColor: c.muted, alignItems: 'center', justifyContent: 'center' },
  month: { backgroundColor: c.primary, borderColor: c.primary },
  pressed: { opacity: 0.6 },
}));
