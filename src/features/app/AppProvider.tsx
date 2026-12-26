import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { resolveLanguage } from '@/i18n/LanguageProvider';
import { useToastStore } from '@/store/toastStore';
import type { Settings } from '@/types/settings';

import { openRepositories, type Repositories } from './openRepositories';

type AppState =
  | { status: 'loading' | 'waiting' }
  | { status: 'error'; error: unknown }
  | { status: 'ready'; repositories: Repositories; settings: Settings };

/** Everything before the calendar is open. */
export type PendingState = Exclude<AppState, { status: 'ready' }>;

interface AppContextValue {
  repositories: Repositories;
  settings: Settings;
  /** Resolves once the change is kept. Never fails: the person is told instead. */
  updateSettings: (change: Partial<Settings>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);
/** Apart from the rest, because the clock on the Windows desktop has settings but no database. */
export const SettingsContext = createContext<Settings | null>(null);

// Started once per launch: the browser lock must not be requested twice.
let opening: ReturnType<typeof openRepositories> | null = null;
let notifyWaiting: () => void = () => undefined;

interface Props {
  fallback: (state: PendingState) => React.ReactNode;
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
      (error: unknown) => active && setState({ status: 'error', error }),
    );
    return () => {
      active = false;
    };
  }, []);

  if (state.status !== 'ready') return fallback(state);

  const updateSettings = (change: Partial<Settings>) => {
    const settings = { ...state.settings, ...change };
    setState({ ...state, settings });
    return state.repositories.settings.save(settings).catch(() => showToast(resolveLanguage(settings.language).t.settingFailed));
  };

  return (
    <SettingsContext.Provider value={state.settings}>
      <AppContext.Provider value={{ repositories: state.repositories, settings: state.settings, updateSettings }}>{children}</AppContext.Provider>
    </SettingsContext.Provider>
  );
}

export function useSettings(): Settings {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside AppProvider');
  return value;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
