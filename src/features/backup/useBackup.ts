import { useState } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { useLanguage } from '@/i18n/LanguageProvider';
import { pickTextFile, saveTextFile } from '@/services/backupFiles';
import { useDataRevision } from '@/store/dataRevision';
import { useToastStore } from '@/store/toastStore';
import { toDayKey } from '@/utils/days';

import { BackupFormatError, parseBackup, serializeBackup } from './backupFormat';

export function useBackup() {
  const { repositories } = useApp();
  const changed = useDataRevision((s) => s.changed);
  const showToast = useToastStore((s) => s.show);
  const { t, digits } = useLanguage();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const run = async (kind: 'export' | 'import', work: () => Promise<void>) => {
    setBusy(kind);
    try {
      await work();
    } catch (error) {
      showToast(error instanceof BackupFormatError ? t.notBackup : t.backupFailed);
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    exportBackup: () =>
      run('export', async () => {
        const [categories, events, occasions, occasionSources] = await Promise.all([repositories.categories.list(), repositories.events.listAll(), repositories.occasions.list(), repositories.occasionSources.list()]);
        const now = new Date();
        await saveTextFile(`koalander-${toDayKey(now)}.json`, serializeBackup({ categories, events, occasions, occasionSources }, now), t.saveBackup);
      }),
    importBackup: () =>
      run('import', async () => {
        const text = await pickTextFile();
        if (text === null) return;
        const count = await repositories.backup.merge(parseBackup(text));
        changed();
        showToast(count === 0 ? t.nothingNew : t.added(digits(count), count === 1));
      }),
  };
}
