import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { BackHandler, Platform } from 'react-native';

/** Answers Android's back gesture, or Escape in a browser, while something on this screen can be closed. */
export function useBack(isActive: boolean, onBack: () => void): void {
  const isFocused = useIsFocused();
  const back = useEffectEvent(onBack);
  useEffect(() => {
    if (!isActive || !isFocused) return;
    if (Platform.OS !== 'web') {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        back();
        return true;
      });
      return () => subscription.remove();
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isActive, isFocused]);
}
