import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { buildRoom } from '../src/studio/street.js';
import { street } from '../src/studio/streetLayout.js';
import { seatX } from '../src/studio/sobaMenu.js';
import { createTrainRide } from '../src/studio/trainRide.js';

test('seeking freezes the train and resuming plays only the remaining crossing', t => {
  let now = 0, position;
  t.mock.method(performance, 'now', () => now);
  const ride = createTrainRide(value => { position = value; });
  ride.depart(false);
  now = 1550;
  ride.advance(now);
  assert.equal(position, .25);
  ride.seek(.5);
  now = 8000;
  ride.advance(now);
  assert.equal(position, .5);
  assert.equal(ride.running, false);
  ride.depart(false);
  now += 1550;
  ride.advance(now);
  assert.equal(position, .75);
  now += 1550;
  ride.advance(now);
  assert.equal(position, 1);
  assert.equal(ride.running, false);
  ride.depart(false);
  assert.equal(position, 0);
});

test('reduced motion holds the last frame and steps through the three stills on demand', t => {
  t.mock.method(performance, 'now', () => 0);
  let position;
  const ride = createTrainRide(value => { position = value; });
  ride.depart(false);
  ride.advance(620);
  ride.advance(Infinity);
  assert.equal(position, .1);
  assert.equal(ride.running, false);
  for (const expected of [.28, .5, .72, 0]) {
    ride.depart(true);
    ride.advance(10000);
    assert.equal(position, expected);
    assert.equal(ride.running, false);
  }
});

// Build the real meshes and camera volumes. Texture painting is unnecessary
// for the projection tests and Node has no DOM canvas.
function streetScene(scene) {
  const ctx = new Proxy({}, {get: () => () => ctx});
  globalThis.document = {createElement: () => ({getContext: () => ctx})};
  globalThis.Path2D = class {};
  try {
    return buildRoom(scene);
  } finally {
    delete globalThis.document;
    delete globalThis.Path2D;
  }
}

test('street idle redraws follow the animated subjects and their reflections', async t => {
  const scene = new Scene();
  const room = streetScene(scene);
  let now = 100;
  t.mock.method(performance, 'now', () => now);
  const camera = new PerspectiveCamera(54, 1.6, .035, 62);
  function preset(name) {
    const [,x,z,yaw,pitch] = street.presets[name];
    camera.position.set(x,1.51,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.fov = 54;
    camera.updateProjectionMatrix();
  }
  function detail(x,y,z) {
    camera.lookAt(x,y,z);
    camera.fov = 5;
    camera.updateProjectionMatrix();
  }
  function frame(time = now) {
    room.animate(time);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null,scene,camera,null);
    return room.moving();
  }

  await t.test('the deck resumes at the current playhead and rests in reduced motion', () => {
    let sampled = 0;
    room.record(1,() => {sampled = now; return (now-100)/4000;});
    preset('turntable');
    assert.equal(frame(),true);
    preset('shelf');
    assert.equal(frame(),false);
    now += 1500;
    preset('turntable');
    assert.equal(frame(),true);
    assert.equal(sampled,now);
    assert.equal(frame(Infinity),false);
    room.record(1);
    assert.equal(frame(),false);
  });

  await t.test('only the served bowl needs frames and the plume settles while away', () => {
    room.meal(0,2,-1,true);
    preset('couch');
    detail(seatX[0],1.235,.194);
    assert.equal(frame(),false);
    detail(seatX[2],1.235,.194);
    assert.equal(frame(),true);
    preset('return');
    assert.equal(frame(),false);
    now += 4700;
    preset('couch');
    assert.equal(frame(),false);
  });

  await t.test('a crossing lamp alone keeps time and a completed train can be called again', () => {
    assert.equal(room.depart(false),true);
    preset('train');
    detail(-1.242,1.61,-6.705);
    assert.equal(frame(),true);
    preset('turntable');
    assert.equal(frame(),false);
    preset('return');
    assert.equal(frame(),false);
    assert.equal(room.depart(false),false);
    now += 6300;
    assert.equal(room.depart(true),true);
    preset('start');
    assert.equal(frame(),false);
  });

  await t.test('a train seen only in wet pavement refreshes the reflection until it stops', () => {
    const road = scene.children.find(obj => obj.isReflector);
    road.updateMatrixWorld();
    let target = null, reflections = 0;
    // Let Three's Reflector compute its own oblique camera and clip plane.
    const renderer = {
      shadowMap:{}, xr:{}, state:{buffers:{depth:{setMask(){}}}},
      getRenderTarget: () => target, setRenderTarget: value => {target = value;},
      render(world,mirror) {
        reflections++;
        world.onBeforeRender(this,world,mirror,target);
      }
    };
    preset('start');
    detail(0,-4.58,-9.2);
    room.rain.set(true);
    room.rain.advance(Infinity,true);
    assert.equal(room.depart(false),true);
    for (let i=1;i<=2;i++) {
      now += 1000;
      assert.equal(frame(),false);
      road.onBeforeRender(renderer,scene,camera);
      assert.equal(room.moving(),true);
      assert.equal(reflections,i);
    }
    frame(Infinity);
    road.onBeforeRender(renderer,scene,camera);
    assert.equal(room.moving(),false);
    assert.equal(reflections,3);
    frame();
    road.onBeforeRender(renderer,scene,camera);
    assert.equal(reflections,3);
    // Scrubbing changes the reflected train without moving the camera.
    room.seekTrain(.72);
    for (let i=0; i<2; i++) {
      frame();
      road.onBeforeRender(renderer,scene,camera);
      assert.equal(room.moving(),false);
      assert.equal(reflections,4);
    }
  });
});
