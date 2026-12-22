import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore } from '@/store/toastStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { font, radius, space, TOUCH } from '@/theme/tokens';

import { AppText } from './AppText';

const VISIBLE_MS = 5000;
/** Longer when there is something to press, so it can be reached with a screen reader too. */
const WITH_ACTION_MS = 10000;

export function ToastHost() {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const toast = useToastStore((state) => state.toast);
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, toast.action ? WITH_ACTION_MS : VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: bottom + 84 }]}>
      {toast && (
        <Animated.View key={toast.id} entering={FadeInDown.duration(200).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(150)} style={styles.toast} accessibilityLiveRegion="polite" role="status">
          <AppText variant="label" style={styles.message}>{toast.message}</AppText>
          {toast.action && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                toast.action?.run();
                dismiss();
              }}
              style={styles.action}
            >
              <AppText variant="label" style={styles.actionText}>{toast.action.label}</AppText>
            </Pressable>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  host: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', maxWidth: 440, minHeight: TOUCH + 4, borderRadius: radius.md, backgroundColor: c.text, paddingStart: space.lg, paddingEnd: space.sm },
  message: { color: c.background, flexShrink: 1, paddingVertical: space.md, paddingEnd: space.sm },
  action: { minHeight: TOUCH, minWidth: TOUCH, justifyContent: 'center', paddingHorizontal: space.md },
  actionText: { color: c.background, fontFamily: font.semibold, textDecorationLine: 'underline' },
}));
