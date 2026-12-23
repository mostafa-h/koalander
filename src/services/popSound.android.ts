import { requireNativeModule } from 'expo';

/** modules/pop-sound, with sounds made by scripts/make-pops.js */
const native = requireNativeModule<{ play(isMonth: boolean): void }>('PopSound');

export const hasPopSound = true;
export const playPops = (count: number): void => native.play(count > 7);
