// Down the Sky | original score and foley. Times are in picture seconds.
import { writeFileSync } from 'node:fs';

const rate = 48000, frames = 20 * rate, tau = 2 * Math.PI;
const track = () => new Float32Array(frames);
const L = track(), R = track(), roomL = track(), roomR = track();
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const samples = t => Math.round(t * rate);
let seed = 0x53746f72;
function noise() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return seed / 2147483648;
}
function smooth(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}
function swell(t, a, b, c, d) {
  return smooth((t - a) / (b - a)) * smooth((d - t) / (d - c));
}

function place(wave, start, gain, pan, send, attack, hold, release) {
  const l = gain * Math.sqrt((1 - pan) / 2), r = gain * Math.sqrt((1 + pan) / 2);
  const begin = samples(start);
  for (let j = 0, i = begin; j < wave.length && i < frames; j++, i++) {
    const t = j / rate;
    const y = wave[j] * smooth(t / attack) * smooth((hold + release - t) / release);
    L[i] += y * l; R[i] += y * r;
    roomL[i] += y * l * send; roomR[i] += y * r * send;
  }
}

// A struck resonator: damp each mode separately; the high modes die first.
function mode(wave, f, amp, decay, phase = 0) {
  const w = tau * f / rate, r = Math.exp(-1 / (rate * decay));
  const a = 2 * r * Math.cos(w), b = r * r;
  let y = amp * Math.sin(phase), prev = amp * Math.sin(phase - w) / r;
  for (let i = 0; i < wave.length; i++) {
    wave[i] += y;
    const next = a * y - b * prev;
    prev = y; y = next;
  }
}
function strike(wave, gain, decay, color) {
  let v = 0;
  const loss = Math.exp(-1 / (rate * decay));
  for (let i = 0; i < Math.min(wave.length, samples(9 * decay)); i++) {
    v += color * (noise() - v);
    wave[i] += v * gain;
    gain *= loss;
  }
}
function felt(time, key, length, gain) {
  const f = hz(key), bass = key < 52, release = bass ? .72 : .46;
  const wave = new Float32Array(samples(length + release));
  const decay = 1.32 * (220 / f) ** .43;
  const modes = bass ? [.74, .56, .29, .17, .066, .048, .022] : [1, .32, .15, .061, .032, .016];
  const stiff = .00006 + .00013 * (f / 800) ** 2;
  modes.forEach((a, n) => {
    const k = n + 1, freq = f * k * Math.sqrt(1 + stiff * (k * k - 1));
    const life = decay / (1 + .32 * n + .09 * n * n);
    const phase = .45 * noise();
    mode(wave, freq * .99955, a * .58, life, phase);
    mode(wave, freq * 1.00061, a * .42, life * .87, phase + .21);
  });
  mode(wave, f * 1.007, .22, .055);
  mode(wave, 142 + noise() * 12, .082, .026);
  strike(wave, .24, .013, .21);
  place(wave, time, gain, (key - 61) * .011 - .09, .36, .0048, length, release);
}
function tine(time, key, gain, pan = .27) {
  const wave = new Float32Array(samples(1.84)), f = hz(key);
  mode(wave, f, .88, .47);
  mode(wave, f * 1.0014, .18, .63);
  mode(wave, f * 2.003, .125, .14);
  mode(wave, f * 3.99, .055, .076);
  mode(wave, f * 5.43, .048, .031);
  mode(wave, 520, .086, .012);
  strike(wave, .28, .005, .32);
  place(wave, time, gain, pan, .52, .0024, 1.34, .5);
}

// Three desks, independent bowing, pitch drift and delayed vibrato.
function strings(start, key, length, gain, pan) {
  const f = hz(key), attack = Math.min(.48, length * .31);
  const bend = .0031 + noise() * .0006;
  for (let k = -1; k <= 1; k++) {
    const wave = new Float32Array(samples(length + .54));
    const step = tau * f * (1 + k * .0035 + noise() * .0011) / rate;
    const vib = tau * (4.85 + noise() * .55), offset = noise() * Math.PI;
    let p = noise() * Math.PI, bow = 0;
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate, breath = Math.sin(4.2 * t + offset);
      p += step * (1 + .0013 * breath + bend * smooth(t / .52) * Math.sin(vib * t + offset));
      bow += .16 * (noise() - bow);
      const s = Math.sin(p), c = Math.cos(p);
      const h2 = 2 * s * c, h3 = 2 * h2 * c - s, h4 = 2 * h3 * c - h2;
      wave[i] = (.89 + .11 * breath) * (s + .39 * h2 + .235 * h3 + .13 * h4
        + .091 * (2 * h4 * c - h3) + .05 * Math.sin(7 * p) + .046 * bow);
    }
    place(wave, start + .04 + noise() * .033, gain * .55, pan + k * .18, .54, attack, length, .54);
  }
}

// 12/8, four dotted beats to a 2.5 s bar. The dive doubles the harmonic pace.
// start, end, bass, rocking piano figure, divisi, dynamic
const harmony = [
  [0, 2.5, 38, [45, 54, 59, 64, 57], [50, 57, 66], .83],         // D6/9
  [2.5, 5, 43, [50, 59, 62, 66, 62], [47, 57, 62], .89],         // Gmaj9
  [5, 6.25, 35, [42, 50, 57, 61], [47, 54, 62], 1.05],          // Bm9
  [6.25, 7.5, 33, [45, 54, 57, 62], [45, 54, 64], .94],          // Dadd9/A
  [7.5, 8.75, 31, [43, 50, 59, 66], [43, 59, 66], 1.09],         // Gmaj9
  [8.75, 10, 33, [45, 52, 55, 61], [45, 55, 64], .98],           // A7
  [10.09, 11.25, 42, [50, 57, 64], [50, 57, 66], 1.15],         // D/F#
  [11.25, 12.5, 43, [50, 59, 64], [47, 55, 62], 1.02],           // G6
  [12.5, 13.75, 40, [47, 55, 62], [47, 55, 66], .94],            // Em9
  [13.75, 15, 33, [45, 52, 61], [45, 55, 64], .86],              // A7
  [15, 16.25, 43, [50, 59, 62], [47, 54, 62], .85],             // Gmaj7
  [16.25, 17.5, 33, [45, 55, 61], [45, 55, 64], .78],            // A9
  [17.5, 18.7, 38, [45, 54, 59, 64], [50, 57, 66], .85],         // D6/9
];
for (const [start, end, root, figure, chord, dyn] of harmony) {
  const duration = end - start, final = start === 17.5;
  felt(start + .009, root, final ? 1.66 : duration * .86, .12 * dyn);
  const rhythm = final ? [.035, .077, .144, .248]
    : duration > 2 ? [.31, .637, 1.04, 1.565, 2.08]
    : figure.length === 4 ? [.192, .419, .623, .935] : [.306, .619, .903];
  figure.forEach((key, j) => felt(start + rhythm[j] + noise() * .009, key,
    final ? 1.1 : Math.min(.79, duration - rhythm[j] + .065), dyn * [.076, .062, .05, .045, .042][j]));
  chord.forEach((key, j) => strings(Math.max(0, start - .21), key, duration + .08,
    dyn * [.053, .043, .035][j], [.23, -.48, -.19][j]));
}

// The same upward fourth returns in close-up, with a different chord beneath it.
// time, pitch, gate, touch, optional music-box doubling
const theme = [
  [.225,69,.34,.86], [.642,74,.40,1,.65], [.98,76,.23,.69], [1.286,78,.76,1.05,.86],
  [2.119,76,.31,.7], [2.536,74,.56,.95,.49], [3.18,71,.49,.83], [3.815,69,.47,.76],
  [4.412,66,.27,.68], [4.762,69,.21,.76], [5.016,71,.47,1.07], [5.615,78,.29,1,.59],
  [5.94,76,.28,.87], [6.258,74,.41,.98], [6.69,73,.3,.73], [7.079,69,.34,.84],
  [7.538,71,.35,.99], [7.94,74,.19,.75], [8.167,78,.42,1,.61], [8.761,76,.31,.98],
  [9.101,74,.23,.74], [9.394,73,.36,.79],
  [10.164,78,.39,1.1,.77], [10.64,81,.58,1.02,.65], [11.303,79,.38,.92],
  [11.716,76,.38,.86], [12.118,74,.3,.8], [12.537,71,.49,.89,.52], [13.17,74,.43,.78],
  [13.793,73,.61,.86], [14.613,69,.35,.64], [15.026,74,.29,.86,.52], [15.325,76,.28,.64],
  [15.663,78,.48,.93,.6], [16.282,76,.48,.82], [16.934,73,.37,.66], [17.558,74,1.27,.94,.62],
];
for (const [t, key, length, touch, box] of theme) {
  felt(t, key, length, touch * .148);
  if (box) tine(t + .024, key + 12, box * .054);
}
tine(3.52, 81, .025, -.24);
tine(4.139, 78, .021, -.16);
tine(13.48, 81, .026);
tine(18.31, 81, .031, .12);
tine(18.827, 86, .037, .035);

// The score briefly loses its upper register inside the cloud.
for (const channel of [L, R, roomL, roomR]) {
  let low = 0;
  for (let i = samples(9.4); i < samples(10.35); i++) {
    low += .067 * (channel[i] - low);
    const veil = swell(i / rate, 9.59, 9.928, 10.04, 10.29);
    channel[i] += veil * (.45 * low - .85 * channel[i]);
  }
}

function bell(time, gain, pan) {
  const wave = new Float32Array(samples(2.1));
  for (const [f, a, decay] of [[1172,.8,.47], [1177,.56,.56], [1806,.27,.29],
    [1813,.17,.27], [2837,.23,.19], [3310,.12,.13], [4510,.06,.059], [596,.17,.027]]) {
    mode(wave, f, a, decay, noise() * .8);
  }
  strike(wave, .72, .007, .55);
  place(wave, time, gain, pan, .41, .001, 1.67, .43);
}
bell(1.755, .076, -.32);
bell(2.002, .052, -.26);
bell(12.906, .064, .2);

// Pawl chatter, not a constant click track: speed, wheel eccentricity and distance.
function coast(a, b, slow, fast, volume, pan) {
  let phase = 0;
  for (let t = a; t < b;) {
    const u = (t - a) / (b - a), wave = new Float32Array(samples(.037));
    const tension = 1 + noise() * .09;
    mode(wave, 880 * tension, .36, .0049);
    mode(wave, 1980 * tension, .4, .0035);
    mode(wave, 3660 * tension, .19, .0031);
    strike(wave, 1.25, .0037, .59);
    const gain = volume * swell(u, 0, .13, .75, 1) * (1 + noise() * .24 + .24 * Math.cos(phase));
    place(wave, t, gain, pan * (1 - .65 * u), .14, .00036, .023, .014);
    phase += tau / 15;
    t += (1 + noise() * .036 + .029 * Math.sin(phase)) / (slow + (fast - slow) * smooth(u));
  }
}
coast(.36, 1.59, 17, 21, .019, -.42);
coast(4.39, 8.91, 19, 52, .022, -.29);
coast(10.19, 12.63, 42, 22, .035, .37);
for (const t of [10.375, 10.84, 11.327, 11.864, 12.454, 13.099, 13.786]) {
  const wave = new Float32Array(samples(.14));
  mode(wave, 174 + noise() * 9, .89, .023);
  mode(wave, 397, .56, .015);
  mode(wave, 1125, .23, .008);
  strike(wave, .69, .014, .27);
  place(wave, t, .035, .14 * noise(), .16, .002, .08, .06);
}

// Two-pole moving noise bands. Each pass has its own direction and Doppler sweep.
function air(start, peak, end, gain, from, to, color) {
  let bottom = 0, body = 0, air1 = 0, air2 = 0;
  for (let i = samples(start); i < samples(end); i++) {
    const t = i / rate, u = (t - start) / (end - start);
    const rise = smooth((t - start) / (peak - start));
    const fall = smooth((end - t) / (end - peak));
    const pan = from + (to - from) * smooth(u);
    const sweep = color * (1.36 - .76 * smooth(u)) * (1 + .12 * Math.sin(7 * t + from));
    const x = noise();
    bottom += .007 * (x - bottom);
    body += .039 * sweep * (x - body);
    air1 += .22 * sweep * (x - air1);
    air2 += .22 * sweep * (air1 - air2);
    const wind = (body - bottom) + .225 * (air2 - body);
    const y = gain * wind * rise * fall * (1 + .095 * Math.sin(11 * t + to) + .06 * Math.sin(17 * t));
    L[i] += y * Math.sqrt(.5 - .5 * pan);
    R[i] += y * Math.sqrt(.5 + .5 * pan);
  }
}
air(0, 4.4, 18.8, .084, -.86, -.54, .83);
air(0, 6.9, 19.2, .081, .85, .66, .93);
air(.24, 2.3, 4.87, .067, -.65, .67, .88);
air(4.24, 5.08, 6.13, .26, .93, -.86, 1.07);
air(4.65, 8.99, 10.51, .196, -.59, .52, .69);
air(6.61, 7.48, 8.72, .153, -.89, .91, 1.21);
air(8.87, 9.93, 10.61, .38, .76, -.96, .58);
air(9.67, 10.048, 10.405, .246, -.8, .93, 1.62);
air(9.97, 10.36, 12.19, .126, -.88, .7, .76);
air(12.19, 13.89, 15.6, .129, .75, -.86, 1.08);

// Predelayed hall: eight unequal paths, orthogonal feedback, air absorption.
const delays = [1423, 1619, 1877, 2017, 2243, 2473, 2731, 3011];
const lines = delays.map(n => new Float32Array(n));
const damping = delays.map(n => .001 ** (n / rate / 1.85));
const taps = new Float64Array(8), head = new Int32Array(8);
for (let i = 0; i < frames; i++) {
  let sum = 0;
  for (let j = 0; j < 8; j++) {
    taps[j] += .42 * (lines[j][head[j]] - taps[j]);
    sum += taps[j];
  }
  const a = i >= 833 ? roomL[i - 833] : 0, b = i >= 983 ? roomR[i - 983] : 0;
  L[i] += .32 * a + .16 * b + .32 * (taps[0] + taps[3] - taps[4] - taps[7]);
  R[i] += .32 * b + .16 * a + .32 * (taps[1] - taps[2] + taps[5] - taps[6]);
  for (let j = 0; j < 8; j++) {
    const input = (j % 2 ? b : a) * (j & 2 ? -.58 : .58);
    lines[j][head[j]] = input + damping[j] * (taps[j] - .25 * sum);
    if (++head[j] === delays[j]) head[j] = 0;
  }
}

// Linked stereo trim, no peak chasing between shots. Reserve >2 dB for encoding.
let peak = 0;
for (const channel of [L, R]) {
  let dc = 0, soft = 0;
  for (let i = 0; i < frames; i++) {
    dc += .003 * (channel[i] - dc);
    soft += .77 * (channel[i] - dc - soft);
    channel[i] = soft * swell(i / rate, 0, .015, 18.99, 20);
    peak = Math.max(peak, Math.abs(channel[i]));
  }
}
if (!(peak > 0 && Number.isFinite(peak))) throw new Error('Invalid mix');
const wav = Buffer.alloc(44 + 4 * frames);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28);
wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(frames * 4, 40);
const scale = 32767 * .76 / peak;
for (let i = 0; i < frames; i++) {
  const dither = .5 * smooth((frames - 1 - i) / 960);
  wav.writeInt16LE(Math.round(L[i] * scale + dither * (noise() + noise())), 44 + 4 * i);
  wav.writeInt16LE(Math.round(R[i] * scale + dither * (noise() + noise())), 46 + 4 * i);
}
writeFileSync('sound.wav', wav);
