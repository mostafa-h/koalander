import { useRouter } from 'expo-router';
import { BookOpen, FileUp, Globe, RefreshCw, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import { useApp } from '@/features/app/AppProvider';
import { fetchOccasions, readAddress } from '@/features/occasions/fetchOccasions';
import { nameIn, OccasionFileError, parseOccasionFile } from '@/features/occasions/occasionFile';
import { useOccasionSources } from '@/features/occasions/useOccasions';
import { syncSource } from '@/features/occasions/useOccasionSync';
import { usePreferences } from '@/features/settings/usePreferences';
import { useLanguage } from '@/i18n/LanguageProvider';
import { pickTextFile } from '@/services/backupFiles';
import { useDataRevision } from '@/store/dataRevision';
import { useToastStore } from '@/store/toastStore';
import { themedStyles } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { formatDay } from '@/utils/calendarSystem';
import { toDayKey } from '@/utils/days';
import { formatTime } from '@/utils/time';

import { AppText } from '../common/AppText';
import { Button, IconButton } from '../common/Button';
import { ThemedSwitch } from '../common/ThemedSwitch';
import { TextField } from '../common/TextField';

/** Occasions from files and services: adding, showing, updating and removing them. */
export function SourceList() {
  const styles = useStyles();
  const router = useRouter();
  const language = useLanguage();
  const { t, digits } = language;
  const { hour24, calendar } = usePreferences();
  const { repositories } = useApp();
  const sources = useOccasionSources();
  const changed = useDataRevision((s) => s.changed);
  const showToast = useToastStore((s) => s.show);
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string>();

  const problem = (error: unknown): string => {
    if (!(error instanceof OccasionFileError)) return t.occasionFailed;
    return error.entry === null ? t.notOccasions : t.badOccasion(digits(error.entry));
  };
  const act = async (id: string, work: () => Promise<void>) => {
    setBusy(id);
    try {
      await work();
    } catch (error) {
      showToast(problem(error));
    } finally {
      setBusy(null);
    }
  };
  const added = (count: number) => {
    changed();
    showToast(t.added(digits(count), count === 1));
  };

  const importFile = () =>
    act('file', async () => {
      const text = await pickTextFile();
      if (text === null) return;
      const content = parseOccasionFile(text);
      await repositories.occasionSources.add(null, content);
      added(content.occasions.length);
    });

  const connect = async () => {
    const url = readAddress(address ?? '');
    if (!url) return setAddressError(t.badAddress);
    setAddressError(undefined);
    setBusy('address');
    try {
      const content = await fetchOccasions(url);
      await repositories.occasionSources.add(url, content);
      added(content.occasions.length);
      setAddress(null);
    } catch (error) {
      setAddressError(error instanceof OccasionFileError ? problem(error) : t.unreachable);
    } finally {
      setBusy(null);
    }
  };

  const refresh = (source: OccasionSource) =>
    act(source.id, async () => {
      const worked = await syncSource(repositories, source);
      changed();
      showToast(worked ? t.updated : t.unreachable);
    });

  const row = (source: OccasionSource) => {
    const name = nameIn(source.content.name, language.id);
    if (removing === source.id) {
      return (
        <View key={source.id} style={styles.panel}>
          <AppText>{t.removeSource(name)}</AppText>
          <View style={styles.end}>
            <Button kind="plain" label={t.keep} onPress={() => setRemoving(null)} />
            <Button kind="danger" label={t.delete} onPress={() => act(source.id, async () => { await repositories.occasionSources.remove(source.id); setRemoving(null); changed(); })} />
          </View>
        </View>
      );
    }
    const when = `${formatDay(toDayKey(source.syncedAt), calendar, language, { month: 'short' })}${language.listSeparator}${formatTime(source.syncedAt, hour24, language)}`;
    const count = source.content.occasions.length;
    return (
      <View key={source.id} style={styles.row}>
        <View style={styles.grow}>
          <AppText>{name}</AppText>
          <AppText variant="small" color="muted" numberOfLines={1}>{[t.items(digits(count), count === 1), source.url === null ? t.fromFile : new URL(source.url).host].join(' · ')}</AppText>
          <AppText variant="small" color={source.failedAt === null ? 'muted' : 'danger'}>{source.failedAt === null ? t.updatedAt(when) : t.notUpdated(when)}</AppText>
        </View>
        {source.url !== null && <IconButton icon={RefreshCw} label={t.updateNow(name)} tone="muted" disabled={busy !== null} onPress={() => refresh(source)} />}
        <IconButton icon={Trash2} label={t.remove(name)} tone="muted" onPress={() => setRemoving(source.id)} />
        <ThemedSwitch label={name} value={source.isShown} onChange={(isShown) => act(source.id, async () => { await repositories.occasionSources.setShown(source.id, isShown); changed(); })} />
      </View>
    );
  };

  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">{t.importedOccasions}</AppText>
      <AppText variant="small" color="muted">{t.importedOccasionsHelp}</AppText>
      {sources.map(row)}
      {address === null ? (
        <View style={styles.buttons}>
          <Button kind="outline" icon={FileUp} label={t.importOccasions} busy={busy === 'file'} disabled={busy !== null} onPress={importFile} />
          <Button kind="outline" icon={Globe} label={t.connectService} disabled={busy !== null} onPress={() => setAddress('')} />
          <Button kind="plain" icon={BookOpen} label={t.fileGuide.open} onPress={() => router.push('/occasion-guide')} />
        </View>
      ) : (
        <View style={styles.panel}>
          <TextField label={t.serviceAddress} placeholder="https://" value={address} onChangeText={setAddress} error={addressError} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="url" inputMode="url" onSubmitEditing={connect} />
          <AppText variant="small" color="muted">{t.servicePrivacy}</AppText>
          <View style={styles.end}>
            <Button kind="plain" label={t.cancel} onPress={() => { setAddress(null); setAddressError(undefined); }} />
            <Button label={t.connect} busy={busy === 'address'} disabled={address.trim() === ''} onPress={connect} />
          </View>
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles((c) => ({
  section: { marginTop: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 60, paddingVertical: space.sm, borderBottomWidth: 1, borderColor: c.border },
  grow: { flex: 1 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.lg },
  panel: { gap: space.lg, padding: space.lg, marginTop: space.md, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface },
  end: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
}));
