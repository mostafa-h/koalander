import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { useToastStore } from '@/store/toastStore';
import type { Settings } from '@/types/settings';

import { openRepositories, type Repositories } from './openRepositories';

type AppState =
  | { status: 'loading' | 'waiting' }
  | { status: 'error'; message: string }
  | { status: 'ready'; repositories: Repositories; settings: Settings };

interface AppContextValue {
  repositories: Repositories;
  settings: Settings;
  updateSettings: (change: Partial<Settings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

// Started once per launch: the browser lock must not be requested twice.
let opening: ReturnType<typeof openRepositories> | null = null;
let notifyWaiting: () => void = () => undefined;

interface Props {
  fallback: (state: Exclude<AppState, { status: 'ready' }>) => React.ReactNode;
}

export function AppProvider({ fallback, children }: PropsWithChildren<Props>) {
  const [state, setState] = useState<AppState>({ status: 'loading' });
  const showToast = useToastStore((s) => s.show);

  useEffect(() => {
    let active = true;
    notifyWaiting = () => active && setState({ status: 'waiting' });
    opening ??= openRepositories(() => notifyWaiting());
    opening.then(
      (opened) => active && setState({ status: 'ready', ...opened }),
      (error: unknown) => active && setState({ status: 'error', message: error instanceof Error ? error.message : String(error) }),
    );
    return () => {
      active = false;
    };
  }, []);

  if (state.status !== 'ready') return fallback(state);

  const updateSettings = (change: Partial<Settings>) => {
    const settings = { ...state.settings, ...change };
    setState({ ...state, settings });
    state.repositories.settings.save(settings).catch(() => showToast('That setting could not be saved'));
  };

  return <AppContext.Provider value={{ repositories: state.repositories, settings: state.settings, updateSettings }}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
