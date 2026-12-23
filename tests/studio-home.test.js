import test from 'node:test';
import assert from 'node:assert/strict';
import { move, stage } from '../src/studio/layout.js';
import { home } from '../src/studio/homeLayout.js';

const radius = .22;
const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const stops = Object.entries(home.presets).map(([id, [, x, z]]) => [id, x, z]);
stops.push(['stand', ...home.stand], ['nookExit', ...home.nookExit]);

function canWalk(x, z, dx, dz) {
  const p = { x, z };
  move(p, dx, dz, home);
  return Math.hypot(p.x - x - dx, p.z - z - dz) < 1e-8;
}

test('home guide, bedside and closet exits all leave space for a first step', () => {
  const [left, right, back, front] = home.bounds;
  for (const [id, [label, , , yaw, pitch]] of Object.entries(home.presets)) {
    assert.ok(label && Number.isFinite(yaw) && Number.isFinite(pitch), id);
  }
  for (const [id, x, z] of stops) {
    assert.ok(left <= x && x <= right && back <= z && z <= front, id);
    for (const [cx, cz, w, d] of home.obstacles) {
      assert.ok(Math.abs(x - cx) >= w/2 + radius || Math.abs(z - cz) >= d/2 + radius,
        `${id} inside furniture at ${cx}, ${cz}`);
    }
    for (const [dx, dz] of steps) {
      assert.ok(canWalk(x, z, dx * .04, dz * .04), `${id} stuck toward ${dx}, ${dz}`);
    }
  }
});

test('all home stops are reachable on foot from the entrance without teleporting', () => {
  // Only enqueue an 8 cm grid neighbour if the real controller can take
  // that entire step. A partial slide or a wall clamp cannot count as arrival.
  const [, startX, startZ] = home.presets.start;
  const [left, right, back, front] = home.bounds;
  const size = .08;
  const queue = [[0, 0]];
  const seen = new Set(['0,0']);
  const pending = new Set(stops);
  for (const [i, j] of queue) {
    const x = startX + i * size, z = startZ + j * size;
    assert.ok(x >= left - 1e-8 && x <= right + 1e-8 && z >= back - 1e-8 && z <= front + 1e-8);
    for (const stop of pending) {
      const [, tx, tz] = stop;
      if (Math.hypot(tx - x, tz - z) <= size && canWalk(x, z, tx - x, tz - z)) pending.delete(stop);
    }
    if (!pending.size) break;
    for (const [di, dj] of steps) {
      const next = [i + di, j + dj];
      const key = next.join(',');
      if (seen.has(key) || !canWalk(x, z, di * size, dj * size)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  assert.deepEqual([...pending].map(([id]) => id), []);
});

test('long steps use home walls and cannot cross the desk or closet', () => {
  const [left, right, , front] = home.bounds;
  const p = { x: -2, z: .31 };
  move(p, -9, 0, home);
  assert.equal(p.x, left);
  Object.assign(p, { x: .44, z: 1.5 });
  move(p, 0, 9, home);
  assert.equal(p.z, front);
  move(p, 0, 1.5 - p.z, home);
  move(p, 9, 0, home);
  assert.equal(p.x, right);

  const [cx, , w] = home.items.closet;
  const [, cz, , d] = home.items.recorder;
  Object.assign(p, { x: .4, z: .15 });
  move(p, 9, 0, home);
  const closetEdge = cx - w/2 - radius;
  assert.ok(p.x <= closetEdge && p.x > closetEdge - .12);
  Object.assign(p, { x: .4, z: .15 });
  move(p, 0, -9, home);
  const deskEdge = cz + d/2 + radius;
  assert.ok(p.z >= deskEdge && p.z < deskEdge + .12);
});

test('both foldback monitors block movement at the stage lip and allow a sidestep', () => {
  for (const side of [-1, 1]) {
    const p = { x: side * 2.64, z: 0 };
    const front = -1.57 + .59/2 + radius;
    move(p, 0, -7, stage);
    assert.ok(p.z >= front && p.z < front + .12);
    move(p, .8 * side, 0, stage);
    assert.ok(Math.abs(p.x) > 3.3);
    move(p, 0, -.6, stage);
    assert.ok(p.z < -1.5);
  }
});
