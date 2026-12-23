import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View, type KeyDownEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useApp } from '@/features/app/AppProvider';
import { DAY_SCALE, dayFace, dayFontFamily } from '@/features/clock/clockFace';
import { dayCard, dayInk } from '@/features/clock/dayInk';
import type { WidgetPlan } from '@/features/clock/widgetPlans';
import { angleAt, restingDay, STEP } from '@/features/clock/dialMath';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { useTheme } from '@/theme/ThemeProvider';
import type { DayKey } from '@/types/event';
import { formatDay } from '@/utils/calendarSystem';
import { fromDayKey, shiftDay } from '@/utils/days';
import { useToday } from '@/utils/useToday';

import { Backdrop, CORNER } from './Backdrop';

// The measures match modules/home-widgets/.../DayDial.kt.
const WIDTH = 522;
const HEIGHT = 700;
const CENTER = -145;
const RADIUS = 301;
const REACH = 368;
const CENTER_REACH = 384;
const DAY_SIZE = 62;
const CENTER_SIZE = 86;
const NAMES = 316;
const LOWEST = 330;
const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
/** One more day than fits on each side, ready to come into view. */
const AROUND = [-3, -2, -1, 0, 1, 2, 3];
const TIMING = { duration: 320, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

/** A day beside a large circle that carries the days around it. It turns by dragging, tapping, or the arrow keys. */
export function DayDial({ width, plansOn }: { width: number; plansOn: (day: DayKey) => WidgetPlan[] }) {
  const { isDark } = useTheme();
  const { daySurface, dayBackground, dayText, dayRing, dayFont, daySize } = useApp().settings;
  const language = useLanguage();
  const { t, isRTL } = language;
  const { calendar } = usePreferences();
  const today = useToday();
  const scale = width / WIDTH;
  const height = HEIGHT * scale;
  const chosenInk = dayInk(daySurface, dayBackground, dayText);
  const ink = chosenInk ?? (isDark ? '#F0EEEA' : '#2B2B2B');
  const ring = dayRing ?? ink;
  const ringStrength = dayRing ? 1 : 0.19;
  const side = isRTL ? 'right' : 'left';
  const size = DAY_SCALE[daySize];
  // Larger numbers need more room on both sides.
  const more = Math.max(0, size - 1);

  /** Days from today: `turn` follows the finger, `nearest` is the day at the middle line. */
  const turn = useSharedValue(0);
  const start = useSharedValue({ turn: 0, angle: 0 });
  const [nearest, setNearest] = useState(0);
  const day = shiftDay(today, nearest);
  useAnimatedReaction(() => Math.round(turn.get()), (now, before) => {
    if (now !== before) scheduleOnRN(setNearest, now);
  });
  useEffect(() => () => cancelAnimation(turn), [turn]);

  const turnTo = (offset: number) => turn.set(withTiming(offset, TIMING));
  /** Degrees from the middle line, and the distance from the center of the circle, in the dial's own measures. */
  const place = (x: number, y: number) => {
    'worklet';
    const across = (isRTL ? width - x : x) / scale - CENTER;
    const down = (y - height / 2) / scale;
    return { angle: angleAt(across, down), reach: Math.hypot(across, down) };
  };
  const pan = Gesture.Pan()
    .activeOffsetY([-5, 5])
    .activeOffsetX([-12, 12])
    .onStart((event) => {
      cancelAnimation(turn);
      start.set({ turn: turn.get(), angle: place(event.x, event.y).angle });
    })
    .onUpdate((event) => {
      const from = start.get();
      turn.set(from.turn - (place(event.x, event.y).angle - from.angle) / STEP);
    })
    .onEnd((event) => {
      const perSecond = -event.velocityY / scale / REACH / ((STEP * Math.PI) / 180);
      turn.set(withTiming(restingDay(turn.get(), perSecond), TIMING));
    });
  const tap = Gesture.Tap().onEnd((event) => {
    const { angle, reach } = place(event.x, event.y);
    const offset = Math.round(angle / STEP);
    // Only the numbers and their dots answer.
    if (reach < RADIUS - 24 || reach > REACH + 70 * size) return;
    turn.set(withTiming(offset === 0 ? 0 : Math.round(turn.get()) + offset, TIMING));
  });

  const month = language.months[calendar.id][calendar.partsOf(day).month - 1] ?? '';
  const weekday = language.weekdays[fromDayKey(day).getDay()] ?? '';
  const names = { color: ink, textAlign: side, writingDirection: isRTL ? 'rtl' : 'ltr' } as const;
  const namesStart = (NAMES + 130 * more) * scale;
  const room = width - namesStart - 12 * scale;
  // Long names are set smaller, by the usual width of a letter.
  const letters = Math.min(30 * scale * size, room / (Math.max(month.length, weekday.length) * 0.68));
  const fitted = { fontSize: letters, lineHeight: letters * 1.27 };
  const plans = plansOn(day);
  // As in DayDial.kt: plans stay large enough to read, and end before the numbers come closer.
  const planSize = Math.min(34, Math.max(28, 11.5 / scale));
  const plansTop = (nearest === 0 ? 58 : 92) * size;
  const heightOf = (plan: WidgetPlan) => planSize * (plan.time === '' ? 1.45 : 2.4);
  let shown = 0;
  for (let y = plansTop; shown < plans.length; shown++) {
    const plan = plans[shown];
    if (!plan || (y += heightOf(plan)) > LOWEST) break;
  }
  const hidden = plans.length - shown;
  const said = formatDay(day, calendar, language, { weekday: 'long' });
  return (
    <View style={{ width, height, borderRadius: CORNER, overflow: 'hidden' }}>
      <Backdrop surface={daySurface} color={dayCard(daySurface, dayBackground, dayText) ?? (isDark ? '#1F1F1E' : '#F0F0F0')} width={width} height={height} />
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t.dial}
          aria-valuetext={[said, ...plans.map((plan) => plan.title)].join(language.listSeparator)}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event) => turnTo(nearest + (event.nativeEvent.actionName === 'increment' ? 1 : -1))}
          {...(Platform.OS === 'web' && {
            tabIndex: 0 as const,
            'aria-valuenow': nearest,
            onKeyDown: (event: KeyDownEvent) => {
              const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: isRTL ? -1 : 1, ArrowLeft: isRTL ? 1 : -1, Home: -nearest }[event.nativeEvent.key];
              if (step === undefined) return;
              event.preventDefault();
              turnTo(nearest + step);
            },
          })}
          style={[fill, Platform.OS === 'web' && { cursor: 'pointer' }]}
        >
          <Svg width={width} height={height} style={fill} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            <Circle cx={isRTL ? WIDTH - CENTER : CENTER} cy={HEIGHT / 2} r={RADIUS} stroke={ring} strokeOpacity={ringStrength} strokeWidth={dayRing ? 3 : 2} fill="none" />
          </Svg>
          {AROUND.map((offset) => nearest + offset).map((offset) => (
            <DialDay
              key={offset}
              offset={offset}
              turn={turn}
              text={language.digits(String(calendar.partsOf(shiftDay(today, offset)).day).padStart(2, '0'))}
              font={dayFontFamily(dayFace(dayFont, isRTL))}
              ink={ink}
              faint={chosenInk ? 0.43 : 0.19}
              ring={ring}
              ringStrength={ringStrength}
              isRTL={isRTL}
              scale={scale}
              size={size}
            />
          ))}
          <View style={{ position: 'absolute', [side]: namesStart, top: 0, bottom: 0, width: room, justifyContent: 'center' }}>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[names, fitted, { opacity: 0.92, fontFamily: isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold' }]}>{month}</Text>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[names, fitted, { opacity: 0.65, fontFamily: isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular' }]}>{weekday}</Text>
          </View>
          <View style={{ position: 'absolute', [side]: namesStart, top: height / 2 + plansTop * scale, width: room }}>
            {plans.slice(0, shown).map((plan, i) => {
              const strong = { fontSize: planSize * scale, lineHeight: planSize * scale * 1.3, opacity: 0.92, fontFamily: isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold' };
              const plain = { fontSize: planSize * scale * 0.83, lineHeight: planSize * scale, opacity: 0.65, fontFamily: isRTL ? 'Vazirmatn_400Regular' : 'Inter_400Regular' };
              // A little smaller, before it is cut short.
              const title = Math.max(0.78, Math.min(1, (room - (plan.isOccasion ? planSize * scale * 1.08 : 0)) / (plan.title.length * planSize * scale * 0.57)));
              const isMore = hidden > 0 && i === shown - 1;
              return (
                <View key={`${i}${plan.title}`} style={{ height: heightOf(plan) * scale }}>
                  {isMore ? (
                    <Text allowFontScaling={false} numberOfLines={1} style={[names, strong, plain]}>{t.more.replace('#', language.digits(hidden + 1))}</Text>
                  ) : (
                    <>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: planSize * scale * 0.4 }}>
                        {plan.isOccasion && <View style={{ width: planSize * scale * 0.68, height: planSize * scale * 0.68, borderRadius: planSize * scale, borderWidth: 4 * scale, borderColor: ring }} />}
                        <Text allowFontScaling={false} numberOfLines={1} style={[names, strong, { flexShrink: 1, fontSize: planSize * scale * title }]}>{plan.title}</Text>
                      </View>
                      {plan.time !== '' && <Text allowFontScaling={false} numberOfLines={1} style={[names, plain]}>{plan.time}</Text>}
                    </>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </GestureDetector>
      {nearest !== 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={t.today} onPress={() => turnTo(0)} style={{ position: 'absolute', [side]: namesStart, top: height / 2 + letters * 1.27 - (44 - letters * 1.27) / 2 + 4, minHeight: 44, minWidth: 64, justifyContent: 'center' }}>
          <Text allowFontScaling={false} numberOfLines={1} style={[names, fitted, { opacity: 0.92, fontFamily: isRTL ? 'Vazirmatn_600SemiBold' : 'Inter_600SemiBold' }]}>{`↺ ${t.today}`}</Text>
        </Pressable>
      )}
    </View>
  );
}

interface DialDayProps {
  offset: number;
  turn: SharedValue<number>;
  text: string;
  font: string;
  ink: string;
  faint: number;
  ring: string;
  ringStrength: number;
  isRTL: boolean;
  scale: number;
  size: number;
}

/** One day on the ring: an arm from the center of the circle, with its dot and number at the end. */
function DialDay({ offset, turn, text, font, ink, faint, ring, ringStrength, isRTL, scale, size }: DialDayProps) {
  const way = isRTL ? -1 : 1;
  const more = Math.max(0, size - 1);
  const large = CENTER_SIZE * scale * size;
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${way * (offset - turn.get()) * STEP}deg` }] }));
  // From 1 at the middle line to 0 a day away.
  const dot = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(offset - turn.get()));
    return { opacity: ringStrength + (Math.max(0.92, ringStrength) - ringStrength) * near, transform: [{ scale: (5 + 2 * near) / 7 }] };
  });
  const number = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(offset - turn.get()));
    const reach = REACH + 45 * more + (CENTER_REACH - REACH + 20 * more) * near;
    return { opacity: faint + (0.92 - faint) * near, transform: [{ translateX: way * reach * scale }, { scale: (DAY_SIZE + (CENTER_SIZE - DAY_SIZE) * near) / CENTER_SIZE }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', [isRTL ? 'right' : 'left']: CENTER * scale, top: (HEIGHT / 2) * scale, width: 0, height: 0 }, arm]}>
      <Animated.View style={[{ position: 'absolute', left: (way * RADIUS - 7) * scale, top: -7 * scale, width: 14 * scale, height: 14 * scale, borderRadius: 7 * scale, backgroundColor: ring }, dot]} />
      <Animated.View style={[{ position: 'absolute', left: -large, top: -large * 0.6, width: large * 2 }, number]}>
        <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: large, lineHeight: large * 1.2, textAlign: 'center', color: ink, fontFamily: font, includeFontPadding: false }}>{text}</Text>
      </Animated.View>
    </Animated.View>
  );
}
