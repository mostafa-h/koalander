import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

interface Props {
  index: number;
  onIndexChange: (index: number) => void;
  renderPage: (index: number) => ReactNode;
  height: number;
}

const TIMING = { duration: 260, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };

/**
 * Endless horizontal pages with only three mounted. Each page sits at a fixed offset from where the
 * pager started, so changing page never moves what is already on screen.
 */
export function Pager({ index, onIndexChange, renderPage, height }: Props) {
  const [origin] = useState(index);
  const [width, setWidth] = useState(0);
  const offset = useSharedValue(0);
  const settled = index - origin;

  useEffect(() => {
    offset.set(withTiming(settled, TIMING));
  }, [settled, offset]);

  const pan = Gesture.Pan()
    .enabled(width > 0)
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onUpdate((event) => {
      offset.set(settled - Math.max(-1, Math.min(1, event.translationX / width)));
    })
    .onEnd((event) => {
      const pull = -event.translationX / width;
      const fling = Math.abs(event.velocityX) > 500 && Math.sign(-event.velocityX) === Math.sign(pull);
      const step = Math.abs(pull) > 0.35 || fling ? Math.sign(pull) : 0;
      offset.set(withTiming(settled + step, TIMING));
      if (step !== 0) scheduleOnRN(onIndexChange, index + step);
    });

  const track = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.get() * width }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height, overflow: 'hidden' }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <Animated.View style={[{ flex: 1 }, track]}>
            {[index - 1, index, index + 1].map((page) => {
              const hidden = page !== index;
              return (
                <View
                  key={page}
                  aria-hidden={hidden}
                  importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
                  style={{ position: 'absolute', top: 0, bottom: 0, width, left: (page - origin) * width }}
                >
                  {renderPage(page)}
                </View>
              );
            })}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}
