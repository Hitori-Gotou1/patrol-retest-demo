import test from 'node:test';
import assert from 'node:assert/strict';
import { createRainSound } from '../src/studio/rainSound.js';

function setup(t, resume = () => Promise.resolve()) {
  const original = globalThis.window;
  const sessions = [];
  globalThis.window = { AudioContext: class {
    currentTime = 1;
    state = 'running';
    targets = [];
    sources = [];
    resume = resume;
    constructor() { sessions.push(this); }
    async close() { this.state = 'closed'; }
    createGain() {
      return {
        gain: { setTargetAtTime: v => this.targets.push(v) },
        connect() {}, disconnect: () => { this.silent = true; }
      };
    }
    createBuffer(count, size, rate) {
      const data = Array.from({ length:count }, () => new Float32Array(size));
      return { rate, data, getChannelData: i => data[i] };
    }
    createBufferSource() {
      const starts = this.sources;
      return { connect() {}, start() { starts.push(this); }, stop() { this.stopped = true; },
        disconnect() { this.disconnected = true; } };
    }
  }};
  const sound = createRainSound();
  t.after(() => {
    sound.dispose();
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  });
  return { sessions, sound };
}

test('window rain is opt-in, stereo, quiet, and stops both loops on release', async t => {
  const { sound, sessions } = setup(t);
  assert.equal(await sound.start(0), false);
  assert.equal(sessions.length, 0);
  assert.deepEqual(await Promise.all([sound.start(.18),sound.start(.18)]), [true,true]);
  assert.equal(sessions.length, 1);
  const audio = sessions[0];
  assert.equal(audio.targets.at(-1), .18);
  assert.equal(audio.sources.length, 2);
  assert.notEqual(audio.sources[0].buffer.data[0].length, audio.sources[1].buffer.data[0].length);
  for (const source of audio.sources) {
    assert.ok(source.loop);
    const { data, rate } = source.buffer;
    assert.equal(rate, 24000);
    assert.equal(data.length, 2);
    assert.ok(data[0].some((v,i) => Math.abs(data[1][i] - v) > .01));
    for (const signal of data) {
      const power = signal.reduce((sum, v) => sum + v*v, 0) / signal.length;
      assert.ok(power > .000001 && power < .002);
    }
  }
  sound.setVolume(1);
  assert.equal(audio.targets.at(-1), .5);
  sound.stop();
  assert.ok(audio.silent);
  assert.equal(audio.state, 'closed');
  assert.ok(audio.sources.every(s => s.disconnected && s.stopped));
  sound.dispose();
  assert.equal(await sound.start(.2), false);
});

test('stop settles a blocked unlock and a stale rejection cannot cancel a new one', async t => {
  const rejectors = [];
  const { sessions, sound } = setup(t, () => new Promise((_, reject) => rejectors.push(reject)));
  const first = sound.start();
  sound.stop();
  assert.equal(await first, false);
  const second = sound.start();
  rejectors[0](new Error('no longer visible'));
  await Promise.resolve();
  assert.equal(sessions[1].state, 'running');
  rejectors[1](new Error('blocked'));
  assert.equal(await second, false);
  assert.ok(sessions.every(s => s.state === 'closed' && !s.sources.length));
});

test('leaving during synthesis prevents late playback, even after audio unlock', async t => {
  const { sessions, sound } = setup(t);
  const pending = sound.start();
  await Promise.resolve();
  sound.dispose();
  assert.equal(await pending, false);
  assert.equal(sessions[0].state, 'closed');
  assert.equal(sessions[0].sources.length, 0);
});
