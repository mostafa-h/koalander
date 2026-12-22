import { useRouter } from 'expo-router';
import { ChevronRight, Download, Upload } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { Segmented } from '@/components/common/Segmented';
import { useApp } from '@/features/app/AppProvider';
import { useBackup } from '@/features/backup/useBackup';
import { useCategories } from '@/features/categories/useCategories';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { space, TOUCH } from '@/theme/tokens';
import type { CalendarId, ThemePreference, WeekStart } from '@/types/settings';

import { version } from '../../../package.json';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Automatic' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const CALENDARS: { value: CalendarId | null; label: string }[] = [
  { value: null, label: 'Automatic' },
  { value: 'gregorian', label: 'Gregorian' },
  { value: 'shamsi', label: 'Shamsi' },
];
const WEEK_STARTS: { value: WeekStart | null; label: string }[] = [
  { value: null, label: 'Auto' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
];

export default function ProfileScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const categories = useCategories();
  const { busy, exportBackup, importBackup } = useBackup();

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xl }]}>
      <AppText variant="display" accessibilityRole="header">Profile</AppText>
      <Section title="Appearance">
        <Segmented label="Theme" options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
      </Section>
      <Section title="Calendar system">
        <Segmented label="Calendar system" options={CALENDARS} value={settings.calendar} onChange={(calendar) => updateSettings({ calendar })} />
      </Section>
      <Section title="Week starts on">
        <Segmented label="Week starts on" options={WEEK_STARTS} value={settings.weekStart} onChange={(weekStart) => updateSettings({ weekStart })} />
      </Section>
      <Section title="Categories">
        <Pressable accessibilityRole="link" accessibilityLabel="Edit categories" onPress={() => router.push('/categories')} style={styles.row}>
          <View style={styles.dots}>
            {categories.slice(0, 8).map((c) => <View key={c.id} style={[styles.dot, { backgroundColor: colors.category[c.color] }]} />)}
          </View>
          <AppText style={styles.grow} numberOfLines={1}>{categories.map((c) => c.name).join(', ') || 'None yet'}</AppText>
          <ChevronRight size={18} color={colors.muted} strokeWidth={1.6} />
        </Pressable>
      </Section>
      <Section title="Backup" note="Your calendar is stored only on this device. Export a copy now and then, or to move to another device. Importing adds to what is here and never removes events.">
        <View style={styles.buttons}>
          <Button kind="outline" icon={Download} label="Export" busy={busy === 'export'} disabled={busy !== null} onPress={exportBackup} />
          <Button kind="outline" icon={Upload} label="Import" busy={busy === 'import'} disabled={busy !== null} onPress={importBackup} />
        </View>
      </Section>
      <AppText variant="small" color="muted">Koalander {version}</AppText>
    </ScrollView>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">{title}</AppText>
      {note !== undefined && <AppText variant="small" color="muted">{note}</AppText>}
      {children}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  content: { padding: space.xl, gap: space.xxl, width: '100%', maxWidth: 560 },
  section: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH + 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  grow: { flex: 1 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 9 },
  buttons: { flexDirection: 'row', gap: space.md },
}));
