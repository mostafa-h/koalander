import { useRouter } from 'expo-router';
import { CalendarDays, CircleUserRound, Plus, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCalendarStore } from '@/store/calendarStore';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space, TOUCH } from '@/theme/tokens';

import { AppText } from '../common/AppText';
import { Button } from '../common/Button';
import { Koala } from '../common/States';

/** Bottom bar on phones, side bar on wide windows. */
export function MainNav({ current, isWide }: { current: string; isWide: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const create = () => router.push({ pathname: '/event/new', params: { day: useCalendarStore.getState().selectedDay } });

  const link = (name: string, label: string, href: '/' | '/profile', Icon: LucideIcon) => {
    const active = current === name;
    return (
      <Pressable accessibilityRole="link" accessibilityLabel={label} aria-current={active ? 'page' : undefined} onPress={() => router.navigate(href)} style={[isWide ? styles.sideItem : styles.bottomItem, isWide && active && styles.sideActive]}>
        <Icon size={21} color={active ? colors.primary : colors.muted} strokeWidth={active ? 2 : 1.6} />
        <AppText variant={isWide ? 'label' : 'caption'} color={active ? 'primary' : 'muted'} maxFontSizeMultiplier={1.2}>{label}</AppText>
      </Pressable>
    );
  };

  if (isWide) {
    return (
      <View role="navigation" style={[styles.side, { paddingTop: insets.top + space.xl }]}>
        <View style={styles.brand}>
          <Koala size={34} />
          <AppText variant="heading">Koalander</AppText>
        </View>
        <Button label="New event" icon={Plus} onPress={create} />
        <View style={styles.sideLinks}>
          {link('index', 'Calendar', '/', CalendarDays)}
          {link('profile', 'Profile', '/profile', CircleUserRound)}
        </View>
      </View>
    );
  }
  return (
    <View role="navigation" style={[styles.bottom, { paddingBottom: insets.bottom }]}>
      {link('index', 'Calendar', '/', CalendarDays)}
      <Pressable accessibilityRole="button" accessibilityLabel="New event" onPress={create} style={({ pressed }) => [styles.create, pressed && styles.pressed]}>
        <Plus size={25} color={colors.onPrimary} strokeWidth={1.75} />
      </Pressable>
      {link('profile', 'Profile', '/profile', CircleUserRound)}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', borderTopWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  bottomItem: { flex: 1, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 3 },
  create: { width: 50, height: 50, borderRadius: radius.pill, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  side: { width: 216, paddingHorizontal: space.lg, gap: space.xl, borderRightWidth: 1, borderColor: c.border },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  sideLinks: { gap: space.xs },
  sideItem: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent' },
  sideActive: { backgroundColor: c.surface, borderColor: c.border },
}));
