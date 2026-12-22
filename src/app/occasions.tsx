import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { Button, IconButton } from '@/components/common/Button';
import { ModalFrame } from '@/components/common/ModalFrame';
import { Segmented } from '@/components/common/Segmented';
import { TextField } from '@/components/common/TextField';
import { DayPicker } from '@/components/events/DayPicker';
import { useApp } from '@/features/app/AppProvider';
import { useOccasionActions, useOwnOccasions } from '@/features/occasions/useOccasions';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage, useStrings } from '@/i18n/LanguageProvider';
import { useCalendarStore } from '@/store/calendarStore';
import { useToastStore } from '@/store/toastStore';
import { themedStyles, useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import type { DayKey } from '@/types/event';
import type { Occasion, OccasionDraft } from '@/types/occasion';
import type { CalendarId } from '@/types/settings';
import { calendarSystems } from '@/utils/calendarSystem';

type Open = { id: string | null; mode: 'edit' | 'delete' } | null;

export default function OccasionsScreen() {
  const styles = useStyles();
  const { t, months, digits } = useLanguage();
  const { settings, updateSettings } = useApp();
  const { calendar } = usePreferences();
  const selectedDay = useCalendarStore((s) => s.selectedDay);
  const occasions = useOwnOccasions();
  const { save, remove } = useOccasionActions();
  const showToast = useToastStore((s) => s.show);
  const [open, setOpen] = useState<Open>(null);

  const finish = (work: Promise<void>) => work.then(() => setOpen(null), () => showToast(t.occasionFailed));
  const close = () => setOpen(null);

  const row = (occasion: Occasion) => {
    if (open?.id === occasion.id && open.mode === 'edit') {
      return <Editor key={occasion.id} initial={occasion} onCancel={close} onSave={(draft) => finish(save(occasion.id, draft))} />;
    }
    if (open?.id === occasion.id) {
      return (
        <View key={occasion.id} style={styles.editor}>
          <AppText>{t.removeOccasion(occasion.name)}</AppText>
          <View style={styles.buttons}>
            <Button kind="plain" label={t.keep} onPress={close} />
            <Button kind="danger" label={t.delete} onPress={() => finish(remove(occasion.id))} />
          </View>
        </View>
      );
    }
    return (
      <View key={occasion.id} style={styles.row}>
        <View style={styles.grow}>
          <AppText>{occasion.name}</AppText>
          <AppText variant="small" color="muted">{`${digits(occasion.day)} ${months[occasion.calendar][occasion.month - 1]}`}</AppText>
        </View>
        <IconButton icon={Pencil} label={t.edit(occasion.name)} tone="muted" onPress={() => setOpen({ id: occasion.id, mode: 'edit' })} />
        <IconButton icon={Trash2} label={t.remove(occasion.name)} tone="muted" onPress={() => setOpen({ id: occasion.id, mode: 'delete' })} />
      </View>
    );
  };

  return (
    <ModalFrame title={t.occasions}>
      <View>
        <SetSwitch label={t.iranianOccasions} note={t.iranianOccasionsHelp} value={settings.iranianOccasions} onChange={(iranianOccasions) => updateSettings({ iranianOccasions })} />
        <SetSwitch label={t.internationalOccasions} note={t.internationalOccasionsHelp} value={settings.internationalOccasions} onChange={(internationalOccasions) => updateSettings({ internationalOccasions })} />
      </View>
      <View>
        <AppText variant="heading" accessibilityRole="header">{t.ownOccasions}</AppText>
        <AppText variant="small" color="muted">{t.ownOccasionsHelp}</AppText>
        {occasions.map(row)}
      </View>
      {open?.id === null ? (
        <Editor initial={{ name: '', calendar: calendar.id, ...calendar.partsOf(selectedDay) }} onCancel={close} onSave={(draft) => finish(save(null, draft))} />
      ) : (
        <Button kind="outline" icon={Plus} label={t.newOccasion} onPress={() => setOpen({ id: null, mode: 'edit' })} />
      )}
    </ModalFrame>
  );
}

function SetSwitch({ label, note, value, onChange }: { label: string; note: string; value: boolean; onChange: (value: boolean) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.grow}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="small" color="muted">{note}</AppText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.secondary, true: colors.accent }}
        thumbColor={colors.surface}
        {...(Platform.OS === 'web' ? { activeThumbColor: colors.surface } : null)}
      />
    </View>
  );
}

/** The day this year on which a yearly date falls, or the last of the month when it is shorter. */
function thisYear({ calendar: id, month, day }: OccasionDraft, near: DayKey): DayKey {
  const calendar = calendarSystems[id];
  const { year } = calendar.partsOf(near);
  return calendar.toDay(year, month, Math.min(day, calendar.daysInMonth(year, month)));
}

function Editor({ initial, onSave, onCancel }: { initial: OccasionDraft; onSave: (draft: OccasionDraft) => void; onCancel: () => void }) {
  const styles = useStyles();
  const t = useStrings();
  const { weekStart } = usePreferences();
  const selectedDay = useCalendarStore((s) => s.selectedDay);
  const [name, setName] = useState(initial.name);
  const [date, setDate] = useState(() => ({ calendar: initial.calendar, month: initial.month, day: initial.day }));
  const [shown, setShown] = useState(() => thisYear(initial, selectedDay));
  const trimmed = name.trim();

  const choose = (calendar: CalendarId, day: DayKey) => {
    const { month, day: number } = calendarSystems[calendar].partsOf(day);
    setDate({ calendar, month, day: number });
    setShown(day);
  };
  const calendars: { value: CalendarId; label: string }[] = [{ value: 'gregorian', label: t.gregorian }, { value: 'shamsi', label: t.shamsi }];

  return (
    <View style={styles.editor}>
      <TextField label={t.name} placeholder={t.occasionHint} value={name} onChangeText={setName} maxLength={80} autoFocus />
      <View style={styles.field}>
        <AppText variant="caption" color="muted">{t.repeatsBy}</AppText>
        <Segmented label={t.repeatsBy} options={calendars} value={date.calendar} onChange={(calendar) => calendar !== date.calendar && choose(calendar, shown)} />
      </View>
      <DayPicker key={date.calendar} value={shown} weekStart={weekStart} calendar={calendarSystems[date.calendar]} onChange={(day) => choose(date.calendar, day)} />
      <View style={styles.buttons}>
        <Button kind="plain" label={t.cancel} onPress={onCancel} />
        <Button label={t.save} disabled={trimmed === ''} onPress={() => onSave({ name: trimmed, ...date })} />
      </View>
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 60, paddingVertical: space.sm, borderBottomWidth: 1, borderColor: c.border },
  grow: { flex: 1 },
  field: { gap: space.xs },
  editor: { gap: space.lg, padding: space.lg, marginVertical: space.sm, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
}));
