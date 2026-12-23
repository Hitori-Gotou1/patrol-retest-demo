import test from 'node:test';
import assert from 'node:assert/strict';
import { exportTake } from '../src/studio/mixdown.js';
import { createStudioSound } from '../src/studio/sound.js';
import { renderPart } from '../src/studio/stems.worker.js';

const rate = 24000, frames = rate * 8;

async function readWav(take) {
  const blob = await exportTake(take);
  assert.equal(blob.type, 'audio/wav');
  assert.equal(blob.size, 44 + 2 * frames);
  const file = new DataView(await blob.arrayBuffer());
  const tag = (start, size) => new TextDecoder().decode(new Uint8Array(file.buffer, start, size));
  assert.equal(tag(0, 4), 'RIFF');
  assert.equal(file.getUint32(4, true), blob.size - 8);
  assert.equal(tag(8, 8), 'WAVEfmt ');
  assert.equal(file.getUint32(16, true), 16);
  assert.equal(file.getUint16(20, true), 1);
  assert.equal(file.getUint16(22, true), 1);
  assert.equal(file.getUint32(24, true), rate);
  assert.equal(file.getUint32(28, true), rate * 2);
  assert.equal(file.getUint16(32, true), 2);
  assert.equal(file.getUint16(34, true), 16);
  assert.equal(tag(36, 4), 'data');
  assert.equal(file.getUint32(40, true), 2 * frames);
  const pcm = new Int16Array(frames);
  for (let i = 0; i < frames; i++) pcm[i] = file.getInt16(44 + 2 * i, true);
  return pcm;
}

function matchSamples(pcm, sample) {
  let error = 0;
  for (let i = 0; i < frames; i++) error = Math.max(error, Math.abs(pcm[i] - sample(i) * 32767));
  assert.ok(error < .55, 'maximum difference in 16-bit PCM units: ' + error);
}

test('an unplayed tape exports the selected faders and original lead without an audio device', async () => {
  const levels = { guitar: 42, bass: 89, drums: 0, mic: 64 };
  const take = readWav({ playing: ['guitar', 'mic', 'guitar', 'drums'], levels, melody: null });
  levels.guitar = 0;
  const guitar = renderPart('guitar').out;
  const lead = renderPart('mic').out;
  matchSamples(await take, i => guitar[i] * .42 + lead[i] * .64);
});

test('a saved eight-beat riff plays twice, with silent beats and an independent note snapshot', async () => {
  const melody = [1, 0, 5, 2, 0, 4, 3, 0];
  const saved = melody.slice();
  const take = readWav({ playing: ['mic'], levels: { mic: 75 }, melody });
  melody.fill(0);
  const pcm = await take;
  const { notes } = renderPart('mic');
  const beat = rate / 2;
  matchSamples(pcm, i => {
    const key = saved[Math.floor(i / beat) % 8];
    return key ? notes[key - 1][i % beat] * .75 : 0;
  });
  assert.deepEqual(pcm.subarray(0, frames / 2), pcm.subarray(frames / 2));
});

test('the full mix reuses the exact preview percussion and leaves headroom without clipping', async t => {
  const previous = globalThis.window;
  globalThis.window = { AudioContext: class {
    currentTime = 0;
    state = 'running';
    resume() {}
    async close() { this.state = 'closed'; }
    createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
    createBuffer(_, frames, sampleRate) {
      const samples = new Float32Array(frames);
      return { sampleRate, copyToChannel(data) { samples.set(data); }, getChannelData() { return samples; } };
    }
  }};
  const sound = createStudioSound();
  t.after(() => {
    sound.dispose();
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
  assert.equal(sound.getStem('drums'), undefined);
  assert.equal(await sound.start(), true);
  sound.stop();
  const ids = ['guitar', 'drums', 'bass', 'mic'];
  const sum = new Float32Array(frames);
  for (const id of ids) {
    const stem = sound.getStem(id);
    for (let i = 0; i < frames; i++) sum[i] += stem.out[i];
  }
  const peak = sum.reduce((v, s) => Math.max(v, Math.abs(s)), 0);
  const pcm = await readWav({ playing: ids, getStem: sound.getStem });
  matchSamples(pcm, i => sum[i] * Math.min(1, .89 / peak));
  const loudest = pcm.reduce((v, s) => Math.max(v, Math.abs(s)), 0);
  assert.ok(loudest > 20000 && loudest <= Math.round(.89 * 32767));
  const lead = sound.getStem('mic');
  const copy = lead.out.slice();
  const riff = await readWav({ playing: ['mic'], melody: Array(8).fill(3), getStem: sound.getStem });
  matchSamples(riff, i => lead.notes[2][i % (rate / 2)]);
  assert.deepEqual(lead.out, copy);
});

test('an empty tape is rejected, but silent lead beats never mute other instruments', async () => {
  const rests = Array(8).fill(0);
  for (const playing of [[], ['mic'], ['drums', 'mic'], ['unknown']]) {
    await assert.rejects(exportTake({ playing, levels: { drums: 0 }, melody: rests }), { code: 'EMPTY_TAKE' });
  }
  const bass = renderPart('bass').out;
  const pcm = await readWav({ playing: ['mic', 'bass'], melody: rests });
  matchSamples(pcm, i => bass[i]);
});
