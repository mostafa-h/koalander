import { requireNativeModule } from 'expo';

import type { Sound } from '@/types/settings';

/** modules/pop-sound */
const native = requireNativeModule<{ prepare(sound: string): void; play(sound: string): void }>('PopSound');

export const hasPopSound = true;
export function preparePops(sound: Sound): void {
  native.prepare(`sound_${sound}_month`);
  native.prepare(`sound_${sound}_week`);
}
export const playPops = (sound: Sound, isMonth: boolean): void => native.play(`sound_${sound}_${isMonth ? 'month' : 'week'}`);
