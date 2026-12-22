import test from 'node:test';
import assert from 'node:assert/strict';
import { items, move, obstacles, presets, stageY, tracks } from '../src/studio/layout.js';
import { renderPart } from '../src/studio/stems.worker.js';

const radius = .22;

test('studio spawn and every quick view leave room to start walking', () => {
  assert.ok(presets.start);
  for (const [id, [, x, z, yaw, pitch]] of Object.entries(presets)) {
    assert.ok([x, z, yaw, pitch].every(Number.isFinite), id);
    assert.ok(Math.abs(x) <= 5.43 && z >= -3.91 && z <= 4.12, id);
    for (const [cx, cz, width, depth] of obstacles) {
      assert.ok(Math.abs(x - cx) >= width / 2 + radius || Math.abs(z - cz) >= depth / 2 + radius,
        `${id} overlaps the equipment at ${cx}, ${cz}`);
    }
    for (const [dx, dz] of [[.04, 0], [-.04, 0], [0, .04], [0, -.04]]) {
      const position = { x, z };
      move(position, dx, dz);
      assert.notDeepEqual(position, { x, z }, id);
    }
  }
});

test('a long frame cannot tunnel through the drums, and diagonal input slides along the kit', () => {
  const [x, z, width, depth] = items.drums;
  const front = z + depth / 2 + radius;
  const position = { x, z: front + 1 };
  move(position, 0, -7);
  assert.ok(position.z >= front && position.z < front + .12);
  move(position, -width / 4, -1);
  assert.ok(Math.abs(position.x - (x - width / 4)) < 1e-6);
  assert.ok(position.z >= front && position.z < front + .12);
  move(position, 0, .5);
  assert.ok(position.z >= front + .5 - 1e-6);
});

test('walking to the walls stops at the room boundary and still allows a turn', () => {
  for (const sign of [-1, 1]) {
    const position = { x: 0, z: 2.6 };
    move(position, sign * 20, 0);
    assert.equal(position.x, sign * 5.43);
    move(position, sign, 20);
    assert.equal(position.z, 4.12);
    move(position, 0, -.45);
    assert.ok(position.z < 4);
  }
});

test('the stage ramp smoothly connects the flat room floor and the raised drum platform', () => {
  assert.equal(stageY(2), 0);
  assert.equal(stageY(items.drums[1]), .16);
  for (let i = 0; i <= 10; i++) {
    const z = -1.06 - i * .036;
    assert.ok(Math.abs(stageY(z) - .016 * i) < 1e-6);
  }
});

test('all four studio parts play four non-silent bars at 120 BPM with headroom for the full band', () => {
  assert.deepEqual(tracks.map(t => t.id).sort(), ['bass', 'drums', 'guitar', 'mic']);
  let peakSum = 0;
  for (const { id } of tracks) {
    const { part, rate, out } = renderPart(id);
    assert.equal(part, id);
    assert.ok(out instanceof Float32Array);
    assert.equal(rate, 24000);
    const barFrames = rate * 4 * 60 / 120;
    assert.equal(out.length, 4 * barFrames);
    let peak = 0;
    for (let bar = 0; bar < 4; bar++) {
      let energy = 0;
      for (let i = bar * barFrames; i < (bar + 1) * barFrames; i++) {
        energy += out[i] * out[i];
        peak = Math.max(peak, Math.abs(out[i]));
      }
      assert.ok(Number.isFinite(energy) && Math.sqrt(energy / barFrames) > .01, `${id} bar ${bar + 1}`);
    }
    peakSum += peak;
  }
  // The sum of absolute peaks bounds any mix, even if all transients line up.
  assert.ok(peakSum * .5 < 1);
});
