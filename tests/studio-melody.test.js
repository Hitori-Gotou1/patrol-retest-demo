import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudioSound } from '../src/studio/sound.js';
import { renderPart } from '../src/studio/stems.worker.js';

test('home riff note bank spans G4 A4 B4 D5 E5 with soft ends and a bounded peak', () => {
  const { notes, rate } = renderPart('mic');
  assert.equal(notes.length, 5);
  notes.forEach((data, i) => {
    assert.equal(data.length, rate / 2);
    assert.equal(Math.abs(data[0]), 0);
    assert.equal(Math.abs(data.at(-1)), 0);
    const peak = data.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
    assert.ok(Math.abs(peak - .26) < .0001);
    const energy = [67, 69, 71, 74, 76].map(midi => {
      const delta = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / rate;
      let x = 0, y = 0;
      for (let k = 0; k < data.length; k++) {
        x += Math.sin(k * delta) * data[k];
        y += Math.cos(k * delta) * data[k];
      }
      return Math.hypot(x, y);
    });
    assert.equal(energy.indexOf(Math.max(...energy)), i);
  });
});

test('home riff changes only the lead, follows the shared clock, survives mute and drives the meters', async t => {
  const oldWindow = globalThis.window;
  const starts = [];
  let audio;
  globalThis.window = { AudioContext: class {
    currentTime = 0;
    state = 'running';
    constructor() { audio = this; }
    resume() {}
    async close() { this.state = 'closed'; }
    createBuffer(_, frames, sampleRate) {
      return { duration: frames / sampleRate, sampleRate, copyToChannel(data) { this.data = data; } };
    }
    createGain() {
      return { gain: { cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} };
    }
    createBufferSource() {
      return { connect() {}, start(when, offset) { starts.push({ when, offset, source: this }); },
        stop(when) { this.end = when; } };
    }
  }};
  const sound = createStudioSound();
  t.after(() => {
    sound.dispose();
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  });
  const pattern = [1, 0, 3, 2, 4, 5, 1, 0];
  sound.setTracks(['bass', 'mic']);
  sound.setMelody([2, 2, 2, 2, 2, 2, 2, 2]);
  assert.equal(sound.meters(), null);
  const starting = sound.start();
  sound.setMelody(pattern.slice());
  assert.equal(await starting, true);
  assert.equal(starts.length, 2);
  const lead = starts[1].source.buffer;
  const half = lead.data.length / 2, beat = half / 8;
  assert.deepEqual(lead.data.slice(0, half), lead.data.slice(half));
  assert.ok(lead.data.slice(0, beat).some(v => v > .05));
  assert.ok(lead.data.slice(beat, 2 * beat).every(v => v === 0));
  audio.currentTime = .08;
  const first = sound.meters();
  assert.equal(first.guitar, 0);
  assert.equal(first.drums, 0);
  assert.ok(first.mic > .9 && first.mic <= 1);
  assert.ok(first.bass > 0 && first.bass <= 1);
  sound.setLevel('mic', .25);
  assert.equal(sound.meters().mic, first.mic / 4);
  audio.currentTime = .78;
  assert.equal(sound.meters().mic, 0);
  audio.currentTime = 8.08;
  assert.ok(sound.meters().time > 8);
  assert.equal(sound.meters().mic, first.mic / 4);
  sound.setMelody(pattern);
  sound.setMelody([3, 2, 0]);
  sound.setMelody([1, 2, 3, 4, 5, 6, 0, 0]);
  assert.equal(starts.length, 2);
  sound.setMelody(null);
  assert.equal(starts.length, 3);
  assert.equal(starts[0].source.end, undefined);
  assert.ok(starts[1].source.end > starts[2].when);
  assert.equal(starts[2].offset, (starts[2].when - starts[0].when) % 8);
  assert.notDeepEqual(starts[2].source.buffer.data, lead.data);
  sound.stop();
  assert.equal(sound.meters(), null);
  sound.setMelody(pattern);
  assert.equal(await sound.start(), true);
  assert.deepEqual(starts.at(-1).source.buffer.data, lead.data);
  sound.setLevel('mic', 0);
  sound.setLevel('bass', 0);
  assert.equal(sound.meters(), null);
  sound.setLevel('bass', 1);
  sound.setTracks([]);
  assert.equal(sound.meters(), null);
});
