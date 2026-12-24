import { requireNativeModule } from 'expo';

import type { WidgetKind } from './homeWidgets';

/** modules/home-widgets */
const native = requireNativeModule<{ configure(json: string): void; canAdd(): boolean; add(kind: WidgetKind): boolean; count(kind: WidgetKind): number }>('HomeWidgets');

export const configureWidgets = (json: string): void => native.configure(json);
export const canAddWidgets = (): boolean => native.canAdd();
/** Opens Android's own question. False when the home screen does not take part. */
export const addWidget = (kind: WidgetKind): boolean => native.add(kind);
/** How many there are on the home screen. */
export const countWidgets = (kind: WidgetKind): number => native.count(kind);
