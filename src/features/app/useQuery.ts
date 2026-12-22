import { useEffect, useState } from 'react';

import { useDataRevision } from '@/store/dataRevision';

import { useApp } from './AppProvider';
import type { Repositories } from './openRepositories';

export interface Query<T> {
  /** Undefined until the first result. While inputs change, the previous result stays. */
  data: T | undefined;
  /** True when `data` belongs to the current inputs. */
  isCurrent: boolean;
  failed: boolean;
}

/** Reads from the database now and again after every write. `key` must describe all inputs of `load`. */
export function useQuery<T>(key: string, load: (repositories: Repositories) => Promise<T>): Query<T> {
  const { repositories } = useApp();
  const revision = useDataRevision((s) => s.revision);
  const [result, setResult] = useState<{ key: string; data: T | undefined; failed: boolean }>();

  useEffect(() => {
    let active = true;
    load(repositories).then(
      (data) => active && setResult({ key, data, failed: false }),
      () => active && setResult((previous) => ({ key, data: previous?.data, failed: true })),
    );
    return () => {
      active = false;
    };
    // `load` is a new function on every render; `key` stands for its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, repositories, revision]);

  return { data: result?.data, isCurrent: result?.key === key, failed: result?.failed ?? false };
}
