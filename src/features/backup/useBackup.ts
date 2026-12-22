import { useState } from 'react';

import { useApp } from '@/features/app/AppProvider';
import { pickTextFile, saveTextFile } from '@/services/backupFiles';
import { useDataRevision } from '@/store/dataRevision';
import { useToastStore } from '@/store/toastStore';
import { toDayKey } from '@/utils/days';

import { parseBackup, serializeBackup } from './backupFormat';

export function useBackup() {
  const { repositories } = useApp();
  const changed = useDataRevision((s) => s.changed);
  const showToast = useToastStore((s) => s.show);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const run = async (kind: 'export' | 'import', work: () => Promise<void>) => {
    setBusy(kind);
    try {
      await work();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    exportBackup: () =>
      run('export', async () => {
        const [categories, events] = await Promise.all([repositories.categories.list(), repositories.events.listAll()]);
        const now = new Date();
        await saveTextFile(`koalander-${toDayKey(now)}.json`, serializeBackup({ categories, events }, now));
      }),
    importBackup: () =>
      run('import', async () => {
        const text = await pickTextFile();
        if (text === null) return;
        const count = await repositories.backup.merge(parseBackup(text));
        changed();
        showToast(count === 0 ? 'Everything in that backup is already here' : `Added ${count} ${count === 1 ? 'event' : 'events'}`);
      }),
  };
}
