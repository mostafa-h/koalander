import { useState } from 'react';
import { Platform, View, type AccessibilityActionEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { useLanguage } from '@/i18n/LanguageProvider';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, TOUCH } from '@/theme/tokens';

interface Props {
  label: string;
  /** The value in words. */
  text: string;
  value: number;
  /** From 0. */
  max: number;
  onChange: (value: number) => void;
}

const KNOB = 22;

/** Chooses a whole number by sliding, tapping, or with the arrow keys. */
export function Slider({ label, text, value, max, onChange }: Props) {
  const styles = useStyles();
  const { isRTL } = useLanguage();
  const [width, setWidth] = useState(0);
  const change = (next: number) => {
    const allowed = Math.max(0, Math.min(max, Math.round(next)));
    if (allowed !== value) onChange(allowed);
  };
  const moveTo = (x: number) => {
    if (width <= KNOB) return;
    const part = (x - KNOB / 2) / (width - KNOB);
    change((isRTL ? 1 - part : part) * max);
  };
  const tap = Gesture.Tap().onEnd((event) => scheduleOnRN(moveTo, event.x));
  // Up and down still scrolls the page.
  const pan = Gesture.Pan().activeOffsetX([-3, 3]).failOffsetY([-12, 12]).onUpdate((event) => scheduleOnRN(moveTo, event.x));

  const onKey = (event: { key: string; preventDefault: () => void }) => {
    const forward = isRTL ? 'ArrowLeft' : 'ArrowRight';
    const back = isRTL ? 'ArrowRight' : 'ArrowLeft';
    const next = event.key === forward || event.key === 'ArrowUp' ? value + 1 : event.key === back || event.key === 'ArrowDown' ? value - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? max : null;
    if (next === null) return;
    event.preventDefault();
    change(next);
  };
  // Only browsers know this event by its key.
  const keys: object = Platform.OS === 'web' ? { tabIndex: 0, onKeyDown: onKey } : {};

  return (
    <GestureDetector gesture={Gesture.Race(pan, tap)}>
      <View
        accessible
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event: AccessibilityActionEvent) => change(value + (event.nativeEvent.actionName === 'increment' ? 1 : -1))}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.area}
        {...keys}
      >
        <View style={styles.track} />
        <View style={[styles.knob, { start: (Math.min(value, max) / max) * Math.max(0, width - KNOB) }]} />
      </View>
    </GestureDetector>
  );
}

const useStyles = themedStyles((c) => ({
  area: { height: TOUCH, justifyContent: 'center' },
  track: { height: 4, borderRadius: radius.pill, backgroundColor: c.secondary },
  knob: { position: 'absolute', width: KNOB, height: KNOB, borderRadius: radius.pill, backgroundColor: c.primary },
}));
