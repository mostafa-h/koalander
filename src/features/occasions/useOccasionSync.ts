import { useEffect } from 'react';
import { AppState } from 'react-native';

import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';
import { useApp } from '@/features/app/AppProvider';
import type { Repositories } from '@/features/app/openRepositories';
import { useDataRevision } from '@/store/dataRevision';

import { fetchOccasions, isDue } from './fetchOccasions';

const CHECK_MS = 15 * 60 * 1000;

/** Fetches one service again. When that fails, what it sent before stays. */
export async function syncSource({ occasionSources }: Repositories, { id, url }: OccasionSource): Promise<boolean> {
  if (url === null) return false;
  try {
    await occasionSources.synced(id, await fetchOccasions(url));
    return true;
  } catch {
    await occasionSources.failed(id);
    return false;
  }
}

/** Keeps services up to date while the app is open: at launch, on return to the app, and as time passes. */
export function useOccasionSync(): void {
  const { repositories } = useApp();
  const changed = useDataRevision((s) => s.changed);

  useEffect(() => {
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const due = (await repositories.occasionSources.list()).filter((source) => isDue(source, Date.now()));
        await Promise.all(due.map((source) => syncSource(repositories, source)));
        if (due.length > 0) changed();
      } catch {
        // Tried again at the next check.
      } finally {
        busy = false;
      }
    };
    void check();
    const timer = setInterval(check, CHECK_MS);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && void check());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [repositories, changed]);
}
