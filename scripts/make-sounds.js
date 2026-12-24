// Writes every sound of the calendar's circles: node scripts/make-sounds.js. Needs ffmpeg.
// Android gets one file for each. The web gets a single file of all of them, with their places in assets/sounds.json.
const { Buffer } = require('buffer');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const rhythm = require('../assets/pops.json');

const RATE = 44100;
const TAU = 2 * Math.PI;
/** Between two sounds in the file for the web. */
const GAP = 0.15;

// Always the same "random" numbers, so that every run makes the same sounds.
let seed = 7;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return (seed / 2147483648) * 2 - 1;
};

const PENTATONIC = [0, 2, 4, 7, 9];
/** Semitones, of which 1.5 is the neutral second of Persian music. */
const SHUR = [0, 1.5, 3, 5, 7, 8, 10];
const scale = (steps, base, degree) => base * 2 ** ((steps[degree % steps.length] + 12 * Math.floor(degree / steps.length)) / 12);
/** Upward, with a small bounce. */
const climb = (i, n) => (n > 7 ? Math.floor((i * 8) / (n - 1)) : i) + (i % 2 ? 1 : 0);
const vary = (pitch, semitones) => pitch * 2 ** ((rnd() * semitones) / 12);

// A voice is a pair: how many seconds it lasts, and its height at each of them. It is asked for every sample in turn.
const partials = (pitch, list, length, attack = 0.002) => [length, (t) => Math.min(1, t / attack) * list.reduce((sum, [times, loud, decay]) => (pitch * times < 16000 ? sum + loud * Math.sin(TAU * pitch * times * t) * Math.exp(-t / decay) : sum), 0)];
const chirp = (pitch, up, length, curve = 1) => {
  let phase = 0;
  return [length, (t) => {
    phase += (TAU * pitch * up ** ((t / length) ** curve)) / RATE;
    return Math.sin(phase) * Math.min(1, t / 0.004) * 0.001 ** (t / length);
  }];
};
const noise = (length, decay, low, high) => {
  let a = 0;
  let b = 0;
  const [upper, lower] = [high, low].map((edge) => 1 - Math.exp((-TAU * edge) / RATE));
  return [length, (t) => {
    a += upper * (rnd() - a);
    b += lower * (a - b);
    return (a - b) * Math.exp(-t / decay) * Math.min(1, t / 0.0008);
  }];
};
/** A string that is struck. */
const pluck = (pitch, length, bright) => {
  const period = RATE / pitch;
  const whole = Math.floor(period);
  const line = new Float64Array(Math.ceil(period) + 2);
  let smooth = 0;
  for (let i = 0; i < whole; i++) line[i] = smooth += bright * (rnd() - smooth);
  const mean = line.reduce((x, y) => x + y, 0) / whole;
  for (let i = 0; i < whole; i++) line[i] -= mean;
  let at = whole;
  let last = 0;
  const ago = (k) => line[(((at - k) % line.length) + line.length) % line.length];
  return [length, () => {
    const now = ago(whole) * (1 - (period - whole)) + ago(whole + 1) * (period - whole);
    line[at++ % line.length] = 0.997 * (0.5 * now + 0.5 * last);
    last = now;
    return now;
  }];
};
/** The pitch bends from `pitch` to `pitch * up`, at once or late, while it dies away. */
const bubble = (pitch, up, decay, { isLate = false, attack = 0.0012, over = 0.35 } = {}) => {
  const length = decay * 6;
  let phase = 0;
  return [length, (t) => {
    const x = Math.min(1, t / (length * over));
    phase += (TAU * pitch * up ** (isLate ? x ** 2 : 1 - (1 - x) ** 2)) / RATE;
    return Math.sin(phase) * Math.min(1, t / attack) * Math.exp(-t / decay);
  }];
};
const add = (...voices) => [Math.max(...voices.map(([length]) => length)), (t) => voices.reduce((sum, [length, at]) => (t < length ? sum + at(t) : sum), 0)];
const gain = ([length, at], amount) => [length, (t) => at(t) * amount];
const later = ([length, at], wait) => [length + wait, (t) => (t < wait ? 0 : at(t - wait))];

/** What the `i`th of `n` notes sounds like; null for silence. `loud` is for sounds that seem louder than they measure. */
const SETS = [
  {
    jitter: 0,
    sounds: {
      pop: [(i, n) => chirp((430 + (450 * i) / (n - 1)) * (i % 2 ? 1.12 : 1), 2.2, 0.07)],
      wrap: [() => add(chirp(250 + 90 * rnd(), 0.45, 0.05, 0.6), gain(noise(0.02, 0.004, 900, 6000), 0.9))],
      water: [(i, n) => {
        const pitch = scale(PENTATONIC, 520, climb(i, n));
        const [drop, echo] = [chirp(pitch, 1.7, 0.1, 2.4), chirp(pitch, 1.7, 0.1, 2.4)];
        return [0.42, (t) => (t < 0.1 ? drop[1](t) : 0) + (t >= 0.17 && t < 0.27 ? 0.28 * echo[1](t - 0.17) : 0)];
      }],
      marimba: [(i, n) => partials(scale(PENTATONIC, 349, climb(i, n)), [[1, 1, 0.11], [3.93, 0.28, 0.03], [9.2, 0.08, 0.012]], 0.55)],
      kalimba: [(i, n) => add(partials(scale(PENTATONIC, 440, climb(i, n)), [[1, 1, 0.24], [2, 0.12, 0.12], [5.4, 0.16, 0.035]], 0.95), gain(noise(0.012, 0.003, 1500, 7000), 0.2))],
      santur: [(i, n) => {
        const pitch = scale(SHUR, 392, climb(i, n));
        return add(pluck(pitch, 0.95, 0.55), pluck(pitch * 1.003, 0.95, 0.55));
      }, 0.85],
      glass: [(i, n) => partials(scale(PENTATONIC, 1047, climb(i, n)), [[1, 1, 0.2], [2.76, 0.35, 0.09], [5.4, 0.12, 0.04]], 0.85, 0.003), 0.7],
      piano: [(i, n) => partials(scale(PENTATONIC, 262, climb(i, n)), [[1, 1, 0.26], [2.001, 0.32, 0.16], [3.004, 0.12, 0.09], [4.01, 0.04, 0.06]], 0.95, 0.009), 0.8],
      pebbles: [() => partials(1500 + 700 * rnd(), [[1, 1, 0.011], [1.83, 0.6, 0.007], [2.71, 0.35, 0.005]], 0.08, 0.0005)],
      clockwork: [(i) => add(partials(i % 2 ? 1900 : 2600, [[1, 0.6, 0.006], [2.4, 0.4, 0.004]], 0.05, 0.0004), gain(noise(0.03, 0.004, 2000, 9000), 1))],
      pencil: [() => add(noise(0.06, 0.012, 300, 1800 + 600 * rnd()), gain(partials(170 + 30 * rnd(), [[1, 1, 0.014]], 0.07), 0.35)), 0.8],
      arcade: [(i, n) => {
        const pitch = scale(PENTATONIC, 523, climb(i, n));
        return [0.07, (t) => [1, 3, 5, 7, 9].reduce((sum, k) => (pitch * k < 16000 ? sum + Math.sin(TAU * pitch * k * t) / k : sum), 0) * Math.min(1, t / 0.002) * (1 - t / 0.07)];
      }, 0.6],
    },
  },
  {
    jitter: 0.006,
    sounds: {
      soap: [(i, n) => add(bubble(vary(820 + (500 * i) / (n - 1), 2), 1.9, 0.009), gain(noise(0.02, 0.004, 2500, 9000), 0.45)), 0.85],
      bubble: [(i, n) => bubble(vary(420 + (320 * i) / (n - 1), 1.5), 2.6, 0.016, { isLate: true, over: 0.6 })],
      big: [(i, n) => add(bubble(vary(190 + (110 * i) / (n - 1), 2), 2.4, 0.026, { over: 0.4 }), gain(noise(0.012, 0.003, 700, 4000), 0.3))],
      underwater: [() => bubble(vary(620, 9), 1.45, 0.028, { isLate: true, attack: 0.004, over: 0.8 })],
      lips: [(i, n) => {
        const pitch = vary(480 + (240 * i) / (n - 1), 1);
        return add(bubble(pitch, 2.3, 0.011, { over: 0.2, attack: 0.0006 }), gain(bubble(pitch * 2.7, 1.5, 0.005, { attack: 0.0006 }), 0.35));
      }],
      gum: [() => add(gain(noise(0.03, 0.005, 1200, 7000), 0.8), later(gain(bubble(vary(430, 3), 0.6, 0.016), 0.8), 0.003))],
      fizz: [() => add(...[0, 0.011, 0.026].map((wait) => later(gain(bubble(vary(2300, 10), 1.35, 0.0045), 0.6 + 0.4 * Math.abs(rnd())), wait))), 0.7],
      cork: [(i, n) => add(bubble(vary(330 + (170 * i) / (n - 1), 1.5), 1.5, 0.02, { over: 0.15, attack: 0.0006 }), gain(noise(0.05, 0.012, 500, 3000), 0.35))],
      rising: [(i, n) => bubble(360 * 4 ** (i / (n - 1)), 1.7, 0.018, { isLate: true, over: 0.6 })],
      bouncy: [(i, n) => {
        const pitch = vary(520 + (260 * i) / (n - 1), 1);
        let phase = 0;
        return [0.1, (t) => {
          phase += (TAU * pitch * (1 - 0.55 * Math.sin(Math.PI * Math.min(1, (t / 0.1) * 1.7)))) / RATE;
          return Math.sin(phase) * Math.min(1, t / 0.002) * Math.exp(-t / 0.022);
        }];
      }],
      one: [(i) => (i ? null : add(bubble(330, 3.1, 0.024, { isLate: true, over: 0.45 }), gain(noise(0.014, 0.003, 1500, 7000), 0.25))), 0.8],
      three: [(i, n) => {
        const k = [0, Math.round(n / 3), Math.round((2 * n) / 3)].indexOf(i);
        return k < 0 ? null : add(bubble([760, 520, 340][k], 2.5, [0.013, 0.018, 0.026][k], { isLate: true, over: 0.5 }), gain(noise(0.012, 0.003, 1500, 7000), 0.2));
      }],
    },
  },
];

/** The notes of a whole month or week, in time with the circles. Not one for every circle of a month, which would blur into a buzz. */
function render(voice, { count, stagger, every }, jitter) {
  const total = Math.ceil(count / every);
  const step = (every * stagger) / 1000;
  const notes = Array.from({ length: total }, (_, i) => voice(i, total) ?? [0, () => 0]);
  const out = new Float64Array(Math.ceil(((total - 1) * step + Math.max(...notes.map(([length]) => length)) + (jitter ? 0.05 : 0.03)) * RATE));
  notes.forEach(([length, at], i) => {
    const start = Math.round((i * step + (jitter && i ? jitter * (1 + rnd()) : 0)) * RATE);
    const samples = Math.floor(length * RATE);
    for (let k = 0; k < samples; k++) out[start + k] += at(k / RATE) * Math.min(1, (samples - k) / (0.006 * RATE));
  });
  // Without the deep rumble, which small speakers cannot play.
  let low = 0;
  return out.map((sample) => sample - (low += (1 - Math.exp((-TAU * 70) / RATE)) * (sample - low)));
}

/** All equally loud, by their loudest 50 ms, and never past the limit. */
function level(samples, loud) {
  const window = Math.floor(0.05 * RATE);
  let sum = 0;
  let most = 0;
  samples.forEach((sample, i) => {
    sum += sample ** 2 - (i >= window ? samples[i - window] ** 2 : 0);
    most = Math.max(most, sum);
  });
  const peak = samples.reduce((high, sample) => Math.max(high, Math.abs(sample)), 0);
  const amount = Math.min((0.2 * loud) / Math.sqrt(most / window), 0.85 / peak);
  return samples.map((sample) => sample * amount);
}

function encode(samples, file, ...options) {
  const raw = Buffer.alloc(samples.length * 2);
  samples.forEach((sample, i) => raw.writeInt16LE(Math.round(sample * 32767), i * 2));
  const from = path.join(os.tmpdir(), `koalander-${process.pid}.raw`);
  fs.writeFileSync(from, raw);
  // Without dates and versions, so that the same sounds make the same files.
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', from, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', ...options, file]);
  fs.rmSync(from);
}

const root = path.join(__dirname, '..');
const android = path.join(root, 'modules/pop-sound/android/src/main/res/raw');
fs.rmSync(android, { recursive: true, force: true });
fs.mkdirSync(android, { recursive: true });
const places = {};
const all = [];
let time = 0;
for (const { jitter, sounds } of SETS) {
  seed = 7;
  for (const [name, [voice, loud = 1]] of Object.entries(sounds)) {
    places[name] = {};
    for (const [kind, count] of [['month', 42], ['week', 7]]) {
      const samples = level(render(voice, { count, ...rhythm[kind] }, jitter), loud);
      encode(samples, path.join(android, `sound_${name}_${kind}.ogg`), '-c:a', 'libvorbis', '-q:a', '5');
      const seconds = samples.length / RATE;
      places[name][kind] = [time, seconds].map((value) => Number(value.toFixed(4)));
      all.push(samples, new Float64Array(Math.round(GAP * RATE)));
      time += seconds + Math.round(GAP * RATE) / RATE;
    }
  }
}
const joined = new Float64Array(all.reduce((sum, part) => sum + part.length, 0));
let at = 0;
for (const part of all) {
  joined.set(part, at);
  at += part.length;
}
encode(joined, path.join(root, 'assets/sounds.mp3'), '-c:a', 'libmp3lame', '-b:a', '112k');
fs.writeFileSync(path.join(root, 'assets/sounds.json'), `{\n${Object.entries(places).map(([name, place]) => `  "${name}": ${JSON.stringify(place)}`).join(',\n')}\n}\n`);
if (process.env.KEEP_WAV) encode(joined, process.env.KEEP_WAV);
