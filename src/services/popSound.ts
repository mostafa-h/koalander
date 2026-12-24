import type { Sound } from '@/types/settings';

/** iOS has no sounds yet. */
export const hasPopSound = false;
/** Loads a sound ahead of its first use. */
export function preparePops(_sound: Sound): void {}
/** Plays with the circles of a month or a week, instead of what was still playing. */
export function playPops(_sound: Sound, _isMonth: boolean): void {}
