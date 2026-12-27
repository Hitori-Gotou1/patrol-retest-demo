import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3, Ray } from 'three';
import { buildRoom } from '../src/studio/street.js';
import { fishWindow, street } from '../src/studio/streetLayout.js';
import { feedPoint, fishPose, feedDuration } from '../src/studio/shoal.js';
import { goldfish } from '../src/studio/goldfish.js';

function withoutPainting(t) {
  const ctx = new Proxy({}, {get: () => () => ctx});
  globalThis.document = {createElement: () => ({getContext: () => ctx})};
  globalThis.Path2D = class {};
  t.after(() => {
    delete globalThis.document;
    delete globalThis.Path2D;
  });
}

test('a tap lands on the glass even from an oblique angle, with turning room on both sides', () => {
  const eye = new Vector3(4,1.51,5);
  for (const u of [-1.6,-1,0,.72,1.5]) {
    const point = new Vector3(fishWindow.x,1.74,fishWindow.z+u);
    const ray = new Ray(eye,point.sub(eye).normalize());
    const x = feedPoint(ray);
    assert.ok(Math.abs(x-Math.max(-1.09,Math.min(1.09,u))) < 1e-10);
    for (let i=0;i<3;i++) {
      const {x:centre,size,yaw} = fishPose(i,{time:0,age:2.86,drop:x});
      assert.ok(Math.abs(centre+.265*size*Math.cos(yaw)-x)<.01);
    }
  }
});

test('veil fins clear the glass, the back wall and the miniature railway when turning', t => {
  withoutPainting(t);
  const point = new Vector3();
  for (let i=0;i<3;i++) {
    const body = goldfish(i);
    const position = body.geometry.attributes.position;
    for (let j=0;j<180;j++) {
      const frame = {time:j*13.543%24,age:j%7===0?feedDuration:(j/13)%6,drop:j%3-1};
      const {x,y,z,yaw,pitch,size,phase} = fishPose(i,frame);
      body.position.set(x,y,z);
      body.rotation.set(0,yaw,pitch*Math.cos(yaw),'YXZ');
      body.scale.setScalar(size);
      body.sway(phase);
      body.updateMatrixWorld();
      for (let k=0;k<position.count;k+=7) {
        point.fromBufferAttribute(position,k).applyMatrix4(body.matrixWorld);
        assert.ok(Math.abs(point.x)<1.69&&point.z<0&&point.z> -1.28);
        assert.ok(point.y<2.18&&point.y>.65);
        assert.ok(point.z>-.936||point.y>1.13);
      }
    }
  }
});

test('the shoal sleeps outside the window, freezes mid-feed, and steps in reduced motion', t => {
  withoutPainting(t);
  const scene = new Scene();
  const room = buildRoom(scene);
  const tank = room.aquarium;
  const camera = new PerspectiveCamera(54,1.6,.035,62);
  function draw(point,now) {
    const [,x,z,yaw,pitch] = street.presets[point];
    camera.position.set(x,1.51,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    room.animate(now);
    scene.onBeforeRender(null,scene,camera,null);
    return room.moving();
  }
  assert.equal(draw('fish',100),true);
  assert.equal(draw('couch',150),false);
  assert.equal(tank.feed(.55,false),true);
  assert.equal(tank.feed(-.9,false),false);
  assert.equal(tank.lamp(false),true);
  assert.equal(draw('fish',250),true);
  const saved = tank.freeze(true);
  assert.ok(saved.light>0&&saved.light<1);
  assert.ok(saved.age>0&&saved.age<1);
  assert.equal(saved.drop,.55);
  assert.equal(draw('fish',8590),false);
  assert.deepEqual(tank.freeze(false),saved);
  for(let j=0;j<=63;j++)draw('fish',9000+100*j);
  assert.equal(tank.freeze(false).age,feedDuration);
  tank.restore(saved);
  assert.equal(draw('fish',Infinity),false);
  assert.deepEqual(tank.freeze(false),saved);
  assert.equal(tank.lamp(true),false);
  assert.equal(tank.feed(-.72,true),true);
  assert.equal(draw('fish',Infinity),false);
  const still = tank.freeze(false);
  assert.equal(still.light,0);
  assert.equal(still.drop,-.72);
  assert.ok(still.age<feedDuration);
  assert.equal(tank.feed(-.72,true),true);
  assert.equal(tank.freeze(false).age,feedDuration);
});
