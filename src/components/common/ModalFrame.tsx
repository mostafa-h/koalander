import { useIsFocused, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStrings } from '@/i18n/LanguageProvider';
import { themedStyles, useIsWide } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { AppText } from './AppText';
import { IconButton } from './Button';

interface Props {
  title: string;
  actions?: ReactNode;
  /** Stays in view above the scrolling content. */
  banner?: ReactNode;
  children: ReactNode;
}

/** Closes the current screen, or goes home when it was opened directly from a link. */
export function useCloseScreen(): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}

/** Full screen on phones, a centered dialog on wide windows. */
export function ModalFrame({ title, actions, banner, children }: Props) {
  const styles = useStyles();
  const t = useStrings();
  const isWide = useIsWide();
  const insets = useSafeAreaInsets();
  const close = useCloseScreen();
  const isFront = useIsFocused();

  useEffect(() => {
    if (Platform.OS !== 'web' || !isFront) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) close();
    };
    // Capture phase, because text inputs stop key events from bubbling.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  return (
    <View style={[styles.backdrop, isWide && styles.scrim]}>
      {isWide && <Pressable accessibilityLabel={t.close} tabIndex={-1} onPress={close} style={styles.outside} />}
      <View role="dialog" aria-modal aria-label={title} style={[styles.panel, isWide ? styles.dialog : { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <IconButton icon={X} label={t.close} onPress={close} />
          <AppText variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>{title}</AppText>
          <View style={styles.actions}>{actions}</View>
        </View>
        {banner}
        {/* Android draws edge to edge, so its window no longer shrinks for the keyboard by itself. */}
        <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={isWide ? styles.shrink : styles.fill}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xxl }]}>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrim: { backgroundColor: c.scrim, padding: space.xl },
  outside: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  panel: { flex: 1, width: '100%', backgroundColor: c.background },
  dialog: { flex: 0, flexGrow: 0, flexShrink: 1, flexBasis: 'auto', maxWidth: 560, maxHeight: '100%', borderRadius: radius.md, borderWidth: 1, borderColor: c.border, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm, minHeight: 60, borderBottomWidth: 1, borderColor: c.border },
  title: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingEnd: space.sm },
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  content: { padding: space.xl, gap: space.xl },
}));
