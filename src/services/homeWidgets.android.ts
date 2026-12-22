import { requireNativeModule } from 'expo';

import type { WidgetConfig, WidgetKind } from './homeWidgets';

/** modules/home-widgets */
const native = requireNativeModule<{ configure(json: string): void; canAdd(): boolean; add(kind: WidgetKind): boolean }>('HomeWidgets');

export const configureWidgets = (config: WidgetConfig): void => native.configure(JSON.stringify(config));
export const canAddWidgets = (): boolean => native.canAdd();
/** Opens Android's own question. False when the home screen does not take part. */
export const addWidget = (kind: WidgetKind): boolean => native.add(kind);
