// Original 4/4 rehearsal, 120 BPM. All four stems are exactly 64 sixteenths.
// Bake once at 24 kHz (~750 KiB per part) so the audio clock can keep time
// independently of frame rate, even when the camera is moving.
const rate = 24000;
const step = rate / 8;
const frames = step * 64;
const { sin, exp } = Math;
const tau = 2 * Math.PI;

function percussion(kind) {
  const seconds = { kick: .46, snare: .3, hat: .13, open: .48, crash: 1.3 }[kind];
  const samples = new Float32Array(seconds * rate);
  let phase = 0, prev = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const noise = 2 * Math.random() - 1;
    const bright = noise - prev;
    prev = noise;
    let y;
    if (kind === 'kick') {
      phase += tau * (48 + 135 * exp(-t * 45)) / rate;
      y = sin(phase) * exp(-t * 11) + bright * .15 * exp(-t * 220);
    } else if (kind === 'snare') {
      y = (sin(tau * 186 * t) + .48 * sin(tau * 342 * t)) * exp(-t * 24)
        + (.75 * noise + .18 * bright) * exp(-t * 16);
    } else {
      y = bright * (.72 + .28 * sin(tau * 913 * t)) * exp(-5 * t / seconds);
    }
    samples[i] = y * Math.min(1, i / 18, (samples.length - i) / 180);
  }
  return samples;
}

// Shared oscillator waves keep the per-note synthesis inexpensive.
function makeWave(part) {
  const wave = new Float32Array(2048);
  const lead = part === 'mic';
  for (let i = 0; i < wave.length; i++) {
    const p = tau * i / wave.length;
    const body = sin(p) + .4 * sin(2 * p) + .28 * sin(3 * p);
    const edge = .32 * sin(4 * p) + .22 * sin(5 * p) + .17 * sin(7 * p);
    wave[i] = lead ? sin(p) + .16 * sin(p * 2) + .075 * sin(p * 3)
      : Math.tanh((body + edge) * (part === 'bass' ? 1.6 : 1.05));
  }
  return wave;
}

function pitched(part, midi, wave) {
  const samples = new Float32Array(rate * .65);
  const lead = part === 'mic';
  const attack = rate * (lead ? .032 : .003);
  const delta = 440 * 2 ** ((midi - 69) / 12) * wave.length / rate;
  const sustain = exp(-(lead ? 1.45 : part === 'bass' ? 2.8 : 3.9) / rate);
  let volume = 1;
  for (let i = 0; i < samples.length; i++) {
    const vibrato = lead ? 68 * sin(i * tau * 5.2 / rate) * Math.min(1, i * 4 / rate) : 0;
    samples[i] = wave[(i * delta + vibrato) & 2047] * volume * Math.min(1, i / attack);
    volume *= sustain;
  }
  return samples;
}

// Five half-second pentatonic guitar notes for the home riff sequencer.
// Faster-decaying upper partials give the initial pick its brightness. The
// short reflected note and release stay inside one beat, even before a rest.
function pluck(midi) {
  const note = new Float32Array(4 * step);
  const delta = tau * 440 * 2 ** ((midi - 69) / 12) / rate;
  const delay = Math.round(rate * .1875);
  let peak = 0;
  for (let i = 0; i < note.length; i++) {
    const t = i / rate;
    const p = delta * i + .17 * sin(tau * 5.3 * t) * t;
    const body = sin(p) + .38 * sin(p * 2.001) + .19 * sin(p * 3.004);
    const edge = .48 * sin(p * 4.01) + .26 * sin(p * 6.02) + .17 * sin(p * 8.046);
    const picked = body * exp(-4.7 * t) + edge * exp(-22 * t);
    const echo = i < delay ? 0 : .145 * note[i - delay];
    note[i] = (picked * Math.min(1, i / 76) + echo) * Math.min(1, (note.length - 1 - i) / 1600);
    peak = Math.max(peak, Math.abs(note[i]));
  }
  for (let i = 0; i < note.length; i++) note[i] *= .26 / peak;
  return note;
}

export function renderPart(part) {
  const out = new Float32Array(frames);
  const cache = new Map();
  const wave = part === 'drums' ? null : makeWave(part);
  function put(at, note, gain, length = 12) {
    if (!cache.has(note)) cache.set(note, part === 'drums' ? percussion(note) : pitched(part, note, wave));
    const sample = cache.get(note);
    const n = Math.min(sample.length, Math.round(length * step));
    const offset = Math.round(at * step);
    // Wrap tails over the downbeat, including the lead's quiet slapback.
    for (let i = 0; i < n; i++) {
      out[(offset + i) % frames] += gain * sample[i] * Math.min(1, (n - i) / 760);
    }
  }

  const chords = [
    [43, 50, 54, 59, 62], [45, 50, 57, 62, 64],
    [40, 47, 55, 62, 67], [45, 52, 57, 62, 64]
  ];
  const roots = [31, 30, 28, 33];
  const melody = [
    [[0, 71, 3], [3, 74, 3], [6, 69, 2], [9, 67, 4], [14, 69, 2]],
    [[0, 66, 5], [6, 64, 2], [8, 66, 3], [11, 69, 2], [13, 74, 3]],
    [[0, 71, 3], [3, 76, 3], [6, 74, 2], [8, 71, 5], [14, 67, 2]],
    [[0, 69, 5], [6, 74, 2], [8, 73, 3], [11, 69, 3]]
  ];
  for (let bar = 0; bar < 4; bar++) {
    const start = bar * 16;
    if (part === 'drums') {
      if (!bar) put(0, 'crash', .26);
      for (let i = 0; i < 16; i += 2) put(start + i, i === 14 ? 'open' : 'hat', i % 4 ? .095 : .17);
      for (const hit of [0, 6, 8, bar % 2 ? 10 : 14]) put(start + hit, 'kick', hit % 4 ? .68 : 1);
      for (const hit of [4, 12]) put(start + hit + .035, 'snare', .56);
      if (bar === 3) for (const hit of [13, 14, 15]) put(start + hit, 'snare', .21 + (hit - 13) * .1);
    } else if (part === 'bass') {
      const root = roots[bar];
      for (const [time, note, length] of [[0, root, 3.6], [4, root + 12, 1.6], [6, root, 2],
        [8, root, 3.7], [12, root + 7, 1.7], [14, roots[(bar + 1) % 4] + 12, 1.8]]) {
        put(start + time, note, time % 4 ? .77 : 1, length);
      }
    } else if (part === 'guitar') {
      for (const [time, duration] of [[0, 3.3], [4, 1.1], [6, 3.5], [10, 1.4], [12, 1.6], [14, 1.5]]) {
        const chord = bar === 3 && time >= 8 ? [45, 52, 57, 61, 64] : chords[bar];
        const up = time % 4 !== 0;
        chord.forEach((note, index) => {
          put(start + time + (up ? 4 - index : index) * .052, note, up ? .68 : 1, duration);
        });
      }
    } else {
      for (const [time, note, duration] of melody[bar]) {
        put(start + time, note, 1, duration);
        put(start + time + 3, note, .15, duration);
      }
    }
  }
  // Even at the volume ceiling the four peak levels together stay below 1.
  let peak = .001;
  for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = { drums: .74, guitar: .44, bass: .4, mic: .26 }[part] / peak;
  for (let i = 0; i < frames; i++) out[i] *= gain;
  const notes = part === 'mic' ? [67, 69, 71, 74, 76].map(pluck) : [];
  return { part, rate, out, notes };
}

// The same renderer is imported on the main thread only when workers are blocked.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data: parts }) => {
    for (const part of parts) {
      const stem = renderPart(part);
      self.postMessage(stem, [stem.out.buffer, ...stem.notes.map(note => note.buffer)]);
    }
  };
}
