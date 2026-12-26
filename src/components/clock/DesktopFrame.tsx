import { useEffect, useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { SettingsContext } from '@/features/app/AppProvider';
import { LanguageProvider } from '@/i18n/LanguageProvider';
import { followSettings } from '@/services/desktopWidgets';
import { DEFAULT_SETTINGS, type LanguageId, type Settings, type Surface } from '@/types/settings';

/** A hand, because it can be dragged. Browsers would show the cursor for text over the numbers, and select them. */
const DRAGGABLE = { cursor: 'grab', userSelect: 'none' } as unknown as ViewStyle;

/** As strong as on Android: see Backdrop.kt. */
const STRENGTH: Record<Surface, number> = { solid: 1, frost: 0.55, glass: 0.3, clear: 0 };

/** The page of a small window on the Windows desktop. It never opens the database, which allows one window only. */
export function DesktopPage({ languageOf, children }: { languageOf: (settings: Settings) => LanguageId | null; children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => followSettings((shared) => setSettings({ ...DEFAULT_SETTINGS, ...shared })), []);
  if (!settings) return null;
  return (
    <SettingsContext.Provider value={settings}>
      <LanguageProvider preference={languageOf(settings) ?? settings.language}>{children}</LanguageProvider>
    </SettingsContext.Provider>
  );
}

/** The card behind a widget, by which it can be dragged. */
export function DesktopCard({ testID, surface, color, children }: { testID: string; surface: Surface; color: string; children: ReactNode }) {
  return (
    // Tauri moves the window when this is dragged.
    <View testID={testID} {...{ dataSet: { tauriDragRegion: 'deep' } }} style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 24, overflow: 'hidden' }, DRAGGABLE]}>
      <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color, opacity: STRENGTH[surface] }} />
      {children}
    </View>
  );
}
