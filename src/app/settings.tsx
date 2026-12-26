import { useRouter } from 'expo-router';
import { Download, Upload } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Button } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { ThemedSwitch } from '@/components/common/ThemedSwitch';
import { TileField } from '@/components/common/TileField';
import { DayPlaceSample } from '@/components/events/DayPlaceSample';
import { useDirectionIcons } from '@/components/common/useDirectionIcons';
import { useApp } from '@/features/app/AppProvider';
import { useBackup } from '@/features/backup/useBackup';
import { CORNERS } from '@/features/appearance/dayShape';
import { useCategories } from '@/features/categories/useCategories';
import { nameIn } from '@/features/occasions/occasionFile';
import { useOccasionSources, useOwnOccasions } from '@/features/occasions/useOccasions';
import { useLanguage } from '@/i18n/LanguageProvider';
import { hasDesktopClock } from '@/services/desktopClock';
import { canChangeIcon } from '@/services/appIcon';
import { hasPopSound } from '@/services/popSound';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { space, TOUCH } from '@/theme/tokens';
import { DAY_PLACES, DAY_SHAPES, type AgendaStyle, type CalendarId, type LanguageId, type ThemePreference, type WeekStart } from '@/types/settings';

import { version } from '../../package.json';

interface Option<T> {
  value: T;
  label: string;
}

export default function SettingsScreen() {
  const styles = useStyles();
  const { id: language, t, digits, listSeparator } = useLanguage();
  const { Forward } = useDirectionIcons();
  const themes: Option<ThemePreference>[] = [{ value: 'system', label: t.automatic }, { value: 'light', label: t.light }, { value: 'dark', label: t.dark }];
  // Each language is written in itself, so it can be found from any other.
  const languageOptions: Option<LanguageId | null>[] = [{ value: null, label: t.automatic }, { value: 'en', label: 'English' }, { value: 'fa', label: 'فارسی' }];
  const calendars: Option<CalendarId | null>[] = [{ value: null, label: t.automatic }, { value: 'gregorian', label: t.gregorian }, { value: 'shamsi', label: t.shamsi }];
  const weekStarts: Option<WeekStart | null>[] = [{ value: null, label: t.auto }, { value: 6, label: t.saturday }, { value: 0, label: t.sunday }, { value: 1, label: t.monday }];
  const agendaStyles: Option<AgendaStyle>[] = [{ value: 'times', label: t.bigTimes }, { value: 'hours', label: t.hourCircles }];
  const { colors } = useTheme();
  const router = useRouter();
  const { settings, updateSettings } = useApp();
  const categories = useCategories();
  const own = useOwnOccasions();
  const sources = useOccasionSources();
  const occasionSummary = [settings.iranianOccasions && t.iranianOccasions, settings.internationalOccasions && t.internationalOccasions, ...sources.filter((s) => s.isShown).map((s) => nameIn(s.content.name, language)), ...own.map((o) => o.name)].filter(Boolean).join(listSeparator);
  const { busy, exportBackup, importBackup } = useBackup();

  return (
    <ModalFrame title={t.settings}>
      <Section title={t.language}>
        <Segmented label={t.language} options={languageOptions} value={settings.language} onChange={(language) => updateSettings({ language })} />
      </Section>
      <Section title={t.appearance}>
        <Segmented label={t.appearance} options={themes} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
        <Pressable accessibilityRole="link" accessibilityLabel={t.editColors} onPress={() => router.push('/colors')} style={styles.row}>
          <View style={styles.dots}>
            {[colors.background, colors.primary, colors.accent].map((color, index) => <View key={index} style={[styles.dot, styles.edge, { backgroundColor: color }]} />)}
          </View>
          <AppText style={styles.grow} numberOfLines={1}>{canChangeIcon ? t.colorsAndIcon : t.appColors}</AppText>
          <Forward size={18} color={colors.muted} strokeWidth={1.6} />
        </Pressable>
      </Section>
      <Section title={t.calendarSystem}>
        <Segmented label={t.calendarSystem} options={calendars} value={settings.calendar} onChange={(calendar) => updateSettings({ calendar })} />
      </Section>
      <Section title={t.weekStart}>
        <Segmented label={t.weekStart} options={weekStarts} value={settings.weekStart} onChange={(weekStart) => updateSettings({ weekStart })} />
      </Section>
      <Section title={t.dayShape}>
        <View role="radiogroup" aria-label={t.dayShape} style={styles.shapes}>
          {DAY_SHAPES.map((dayShape) => {
            const isOn = dayShape === settings.dayShape;
            return (
              <Pressable key={dayShape} role="radio" aria-checked={isOn} accessibilityLabel={t.dayShapes[dayShape]} onPress={() => updateSettings({ dayShape })} style={styles.shape}>
                <View style={[styles.sample, { borderRadius: SAMPLE * CORNERS[dayShape] }, isOn && styles.chosen]} />
              </Pressable>
            );
          })}
        </View>
      </Section>
      <Section title={t.agendaStyle}>
        <Segmented label={t.agendaStyle} options={agendaStyles} value={settings.agendaStyle} onChange={(agendaStyle) => updateSettings({ agendaStyle })} />
        <TileField label={t.dayPlace} options={DAY_PLACES.map((value) => ({ value, label: t.dayPlaces[value] }))} value={settings.dayPlace} onChange={(dayPlace) => updateSettings({ dayPlace })} sample={(place, color, accent) => <DayPlaceSample place={place} color={color} accent={accent} />} />
        {settings.dayPlace !== 'layer' && (
          <View style={styles.switch}>
            <View style={styles.grow}>
              <AppText>{t.alwaysShowDay}</AppText>
              <AppText variant="small" color="muted">{t.alwaysShowDayHelp}</AppText>
            </View>
            <ThemedSwitch label={t.alwaysShowDay} value={settings.alwaysShowDay} onChange={(alwaysShowDay) => updateSettings({ alwaysShowDay })} />
          </View>
        )}
      </Section>
      {hasPopSound && (
        <Section title={t.sound}>
          <View style={styles.switch}>
            <AppText style={styles.grow}>{t.popSound}</AppText>
            <ThemedSwitch label={t.popSound} value={settings.popSound} onChange={(popSound) => updateSettings({ popSound })} />
          </View>
          <Pressable accessibilityRole="link" accessibilityLabel={t.chooseSound} onPress={() => router.push('/sounds')} style={styles.row}>
            <AppText style={styles.grow} numberOfLines={1}>{settings.popSound ? t.sounds[settings.sound][0] : t.silent}</AppText>
            <Forward size={18} color={colors.muted} strokeWidth={1.6} />
          </Pressable>
        </Section>
      )}
      <Section title={t.categories}>
        <Pressable accessibilityRole="link" accessibilityLabel={t.editCategories} onPress={() => router.push('/categories')} style={styles.row}>
          <View style={styles.dots}>
            {categories.slice(0, 8).map((c) => <View key={c.id} style={[styles.dot, { backgroundColor: colors.category[c.color] }]} />)}
          </View>
          <AppText style={styles.grow} numberOfLines={1}>{categories.map((c) => c.name).join(listSeparator) || t.noneYet}</AppText>
          <Forward size={18} color={colors.muted} strokeWidth={1.6} />
        </Pressable>
      </Section>
      <Section title={t.occasions}>
        <Pressable accessibilityRole="link" accessibilityLabel={t.editOccasions} onPress={() => router.push('/occasions')} style={styles.row}>
          <AppText style={styles.grow} numberOfLines={1}>{occasionSummary || t.occasionsOff}</AppText>
          <Forward size={18} color={colors.muted} strokeWidth={1.6} />
        </Pressable>
      </Section>
      {/* Only Android and Windows have the widgets. */}
      {(Platform.OS === 'android' || hasDesktopClock) && (
        <Section title={t.clock}>
          <Pressable accessibilityRole="link" accessibilityLabel={t.openClock} onPress={() => router.push('/clock')} style={styles.row}>
            <View style={styles.dots}>
              {[settings.clockColor, settings.clockDotColor].map((color, index) => <View key={index} style={[styles.dot, styles.edge, { backgroundColor: color }]} />)}
            </View>
            <AppText style={styles.grow} numberOfLines={1}>{hasDesktopClock ? t.onDesktop : t.clockSummary}</AppText>
            <Forward size={18} color={colors.muted} strokeWidth={1.6} />
          </Pressable>
        </Section>
      )}
      <Section title={t.backup} note={t.backupHelp}>
        <View style={styles.buttons}>
          <Button kind="outline" icon={Download} label={t.export} busy={busy === 'export'} disabled={busy !== null} onPress={exportBackup} />
          <Button kind="outline" icon={Upload} label={t.import} busy={busy === 'import'} disabled={busy !== null} onPress={importBackup} />
        </View>
      </Section>
      <AppText variant="small" color="muted">Koalander {digits(version)}</AppText>
    </ModalFrame>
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

const SAMPLE = 40;

const useStyles = themedStyles((c) => ({
  section: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: TOUCH + 8, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border },
  switch: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  grow: { flex: 1 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 9 },
  edge: { borderWidth: 1, borderColor: c.muted },
  shapes: { flexDirection: 'row', justifyContent: 'space-between' },
  shape: { minWidth: TOUCH, minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  sample: { width: SAMPLE, height: SAMPLE, backgroundColor: c.secondary },
  chosen: { backgroundColor: c.accent },
  buttons: { flexDirection: 'row', gap: space.md },
}));
