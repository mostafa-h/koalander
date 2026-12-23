// Writes the pop sounds of the Android app: node scripts/make-pops.js. The web app plays the same notes itself (popSound.web.ts).
const { Buffer } = require('buffer');
const fs = require('fs');
const path = require('path');

const settings = require('../assets/pops.json');

const RATE = 44100;
const out = path.join(__dirname, '../modules/pop-sound/android/src/main/res/raw');
fs.mkdirSync(out, { recursive: true });

for (const [name, count] of [['pops_month', 42], ['pops_week', 7]]) {
  // The same as popNotes in src/features/calendar/pops.ts.
  const { stagger, every } = count > 7 ? settings.month : settings.week;
  const total = Math.ceil(count / every);
  const samples = new Float64Array(Math.ceil((((total - 1) * every * stagger) / 1000 + settings.length + 0.02) * RATE));
  for (let i = 0; i < total; i++) {
    const pitch = (settings.low + ((settings.high - settings.low) * i) / (total - 1)) * (i % 2 === 0 ? 1 : 1.12);
    const start = Math.round(((i * every * stagger) / 1000) * RATE);
    let phase = 0;
    for (let n = 0; n < settings.length * RATE; n++) {
      const t = n / RATE;
      phase += (2 * Math.PI * pitch * 2.2 ** (t / settings.length)) / RATE;
      const volume = t < 0.004 ? t / 0.004 : 0.001 ** ((t - 0.004) / (settings.length - 0.004));
      samples[start + n] += Math.sin(phase) * volume;
    }
  }
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample * 0.8)) * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(out, `${name}.wav`), data);
}
