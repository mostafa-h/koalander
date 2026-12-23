import { popNotes } from '@/features/calendar/pops';

import settings from '../../assets/pops.json';

export const hasPopSound = true;
const VOLUME = 0.16;

let context: AudioContext | undefined;
let last: GainNode | undefined;

export function playPops(count: number): void {
  // Browsers keep pages silent until the first click or key.
  if (!navigator.userActivation?.hasBeenActive) return;
  context ??= new AudioContext();
  const audio = context;
  if (audio.state !== 'running') void audio.resume();
  last?.disconnect();
  const output = audio.createGain();
  output.gain.value = VOLUME;
  output.connect(audio.destination);
  last = output;
  for (const { at, pitch } of popNotes(count)) {
    const start = audio.currentTime + 0.02 + at;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    // A bubble: the pitch shoots up while it fades.
    tone.frequency.setValueAtTime(pitch, start);
    tone.frequency.exponentialRampToValueAtTime(pitch * 2.2, start + settings.length);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(1, start + 0.004);
    volume.gain.exponentialRampToValueAtTime(0.001, start + settings.length);
    tone.connect(volume).connect(output);
    tone.start(start);
    tone.stop(start + settings.length);
  }
}
