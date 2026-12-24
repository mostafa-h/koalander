import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useStrings } from '@/i18n/LanguageProvider';
import { addWidget, countWidgets, type WidgetKind } from '@/services/homeWidgets';
import { useToastStore } from '@/store/toastStore';

/** How long a home screen may take to show its question, and to place the widget after it. */
const PATIENCE_MS = 2500;

/**
 * Asks the home screen for a widget and says how it went. Android itself stays silent when a home
 * screen ignores the request, so this looks whether a question appeared and whether there is one more widget.
 */
export function useAddWidget(): (kind: WidgetKind) => void {
  const t = useStrings();
  const showToast = useToastStore((s) => s.show);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  return useCallback(
    (kind) => {
      stop.current?.();
      const before = countWidgets(kind);
      const tell = () => {
        stop.current?.();
        showToast(countWidgets(kind) > before ? t.widgetAdded : t.widgetNotAdded);
      };
      let timer = setTimeout(tell, PATIENCE_MS);
      const watch = AppState.addEventListener('change', (state) => {
        clearTimeout(timer);
        // The question covers the app. The answer is known soon after it is gone.
        if (state === 'active') timer = setTimeout(tell, PATIENCE_MS);
      });
      stop.current = () => {
        clearTimeout(timer);
        watch.remove();
      };
      if (!addWidget(kind)) tell();
    },
    [showToast, t],
  );
}
