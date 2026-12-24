import type { Sound } from '@/types/settings';

import file from '../../assets/sounds.mp3';
import places from '../../assets/sounds.json';

export const hasPopSound = true;
/** A sound that is later than this no longer goes with the circles. */
const LATE_MS = 250;
const VOLUME = 0.5;

let context: AudioContext | undefined;
let data: Promise<ArrayBuffer> | undefined;
let sounds: Promise<AudioBuffer> | undefined;
let playing: AudioBufferSourceNode | undefined;
let turn = 0;

/** All sounds are in one file, so once it is here they also work offline. */
export function preparePops(_sound?: Sound): void {
  data ??= fetch(file).then((response) => {
    if (!response.ok) throw new Error(`Sounds: ${response.status}`);
    return response.arrayBuffer();
  });
  // Tried again the next time.
  data.catch(() => (data = undefined));
}

export function playPops(sound: Sound, isMonth: boolean): void {
  // Browsers keep pages silent until the first click or key.
  if (!navigator.userActivation?.hasBeenActive) return;
  context ??= new AudioContext();
  const audio = context;
  if (audio.state !== 'running') void audio.resume();
  preparePops();
  sounds ??= data?.then((bytes) => audio.decodeAudioData(bytes.slice(0)));
  const mine = ++turn;
  const asked = performance.now();
  const isFirst = playing === undefined;
  playing?.stop();
  sounds?.then(
    (buffer) => {
      if (mine !== turn || (!isFirst && performance.now() - asked > LATE_MS)) return;
      const [start = 0, length = 0] = places[sound][isMonth ? 'month' : 'week'];
      playing = audio.createBufferSource();
      playing.buffer = buffer;
      const volume = audio.createGain();
      volume.gain.value = VOLUME;
      playing.connect(volume).connect(audio.destination);
      playing.start(0, start, length);
    },
    () => (sounds = undefined),
  );
}
