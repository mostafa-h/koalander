import { requireNativeModule } from 'expo';

/** modules/home-widgets */
const native = requireNativeModule<{ configure(json: string): void }>('HomeWidgets');

export const configureWidgets = (json: string): void => native.configure(json);
