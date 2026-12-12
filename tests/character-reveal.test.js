import test from 'node:test';
import assert from 'node:assert/strict';
import { characterFrame, posterOpacities, restingFrame } from '../src/composables/characterFrame.js';

const nijika = restingFrame(1);
const toRyo = ms => characterFrame(nijika, 2, ms, 1);

function checkStack(layers) {
  assert.equal(new Set(layers.map(layer => layer.index)).size, layers.length);
  const opacity = posterOpacities(layers);
  assert.equal(opacity[0], 1);
  let remaining = 1;
  for (let i = layers.length - 1; i >= 0; i--) {
    assert.ok(Math.abs(remaining * opacity[i] - layers[i].weight) < 1e-10);
    remaining *= 1 - opacity[i];
  }
  assert.equal(remaining, 0);
}

test('整张海报保持实底，单份正文在两张海报等重时换人', () => {
  for (let ms = 0; ms <= 150; ms++) {
    const frame = toRyo(ms);
    checkStack(frame.layers);
    assert.equal(frame.text, ms < 45 ? 1 : 2);
    assert.ok(frame.alpha >= .35 && frame.alpha <= 1);
    const weight = frame.layers.find(layer => layer.index === 2).weight;
    if (ms < 45) assert.ok(weight < .5);
    if (ms === 45) assert.equal(weight, .5);
    if (ms > 45) assert.ok(weight > .5);
    if (ms >= 90) {
      assert.equal(frame.alpha, 1);
      assert.equal(frame.layers.length, 1);
    }
  }
  assert.equal(toRyo(45).alpha, .35);
  assert.equal(toRyo(0).layers[1].scale, 1.02);
  assert.equal(toRyo(45).x, 4);
  assert.deepEqual(toRyo(150), restingFrame(2));
  assert.deepEqual(toRyo(300), restingFrame(2));
});

test('打断、折返和再次改选保留当前比例、深浅和位置，最多四层', () => {
  let frame = toRyo(37);
  for (const target of [1, 3, 0, 2, 3, 1, 0]) {
    const first = characterFrame(frame, target, 0, -1);
    assert.deepEqual(first.layers.filter(layer => layer.weight), frame.layers);
    for (const key of ['alpha', 'x', 'text']) assert.equal(first[key], frame[key]);
    frame = characterFrame(frame, target, 41, -1);
    checkStack(frame.layers);
    assert.ok(frame.layers.length <= 4);
    assert.deepEqual(characterFrame(frame, target, 150, -1), restingFrame(target));
  }
  assert.ok(characterFrame(toRyo(30), 1, 20, -1).alpha > toRyo(30).alpha);
  assert.equal(characterFrame(toRyo(75), 1, 45, -1).x, -4);
});

test('低性能模式省去位移和缩放，保留图文同帧交接', () => {
  for (const ms of [0, 15, 45, 60, 90, 150]) {
    const frame = characterFrame(nijika, 2, ms, 1, true);
    assert.equal(frame.x, 0);
    assert.ok(frame.layers.every(layer => layer.scale === 1));
    assert.equal(frame.alpha, toRyo(ms).alpha);
    assert.equal(frame.text, toRyo(ms).text);
    assert.deepEqual(posterOpacities(frame.layers), posterOpacities(toRyo(ms).layers));
  }
});
