import { requireNativeModule } from 'expo';

/** modules/app-icon */
const native = requireNativeModule<{ choose(icon: string): void }>('AppIcon');

export const canChangeIcon = true;
/** Takes effect when the app is left. */
export const chooseIcon = (id: string): void => native.choose(id);
