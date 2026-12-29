import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Raycaster, Scene, Vector2 } from 'three';
import { move } from '../src/studio/layout.js';
import { createTargets } from '../src/studio/walk.js';
import { coast, carX, carZ, inCar, doors, coastFrame, coastSeconds, coastStops, createJourney } from '../src/studio/coastLayout.js';
import { buildRoom } from '../src/studio/coast.js';
import { streetCue } from '../src/studio/streetSound.js';
import { rate } from '../src/studio/pluck.js';

test('both doorways link a continuous aisle to the platform, without access to the track',()=>{
  let p={x:1,z:doors[1]};
  move(p,-4.96,0,coast);
  assert.ok(inCar(p));
  assert.ok(Math.abs(p.x-carX)<.001);
  move(p,0,-7.4,coast);
  assert.ok(Math.abs(p.z-doors[0])<.001);
  move(p,5,0,coast);
  assert.ok(!inCar(p));
  for(const z of [-10.4,carZ,6]){
    p={x:0,z};
    move(p,-10,0,coast);
    assert.ok(!inCar(p));
  }
  const aisle={x:carX,z:carZ};
  move(aisle,0,30,coast);
  assert.ok(aisle.z<2.93&&aisle.z>doors[1]);
  move(aisle,0,-30,coast);
  assert.ok(aisle.z> -8.43&&aisle.z<doors[0]);
});

test('every guide pose has clear footing and the expected F target',()=>{
  const {pick}=createTargets(coast);
  const camera=new PerspectiveCamera(54,1.6,.035,62);
  const ray=new Raycaster();
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(coast.presets)){
    assert.ok(!coast.obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.22&&Math.abs(z-b)<d/2+.22),id);
    camera.position.set(x,1.51,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2(),camera);
    assert.equal(pick(ray),({start:'tram',gate:'tram',aisle:'couch'})[id]??id,id);
  }
});

test('shut the doors before any movement and reopen only at the platform',()=>{
  assert.deepEqual(coastFrame(0),{distance:0,closed:0});
  assert.deepEqual(coastFrame(1),{distance:180,closed:0});
  let last=0;
  for(let i=0;i<=1000;i++){
    const {distance,closed}=coastFrame(i/1000);
    assert.ok(distance>=last);
    last=distance;
    if(distance>0&&distance<180)assert.equal(closed,1);
  }
});

test('the journey holds the last painted frame, resumes, and stops exactly at the station',t=>{
  let now=815,frame;
  t.mock.method(performance,'now',()=>now);
  const route=createJourney(at=>{frame=at;},()=>{});
  route.toggle(false);
  now+=coastSeconds*250;
  assert.ok(route.advance(now));
  assert.equal(frame,.25);
  now+=41000;
  route.toggle(false);
  assert.equal(route.position,.25);
  route.toggle(false);
  now+=coastSeconds*250;
  route.advance(now);
  assert.equal(route.position,.5);
  assert.equal(route.advance(Infinity),false);
  assert.equal(route.position,.5);
  for(const at of [.51,.655,0,...coastStops.map(s=>s.at)]){
    route.toggle(true);
    assert.equal(route.running,false);
    assert.equal(frame,at);
  }
  route.toggle(false);
  now+=coastSeconds*1000;
  assert.equal(route.advance(now),false);
  assert.equal(frame,0);
  assert.equal(route.running,false);
  route.seek(1);
  assert.equal(route.position,1);
  route.toggle(false);
  assert.equal(route.position,0);
  assert.equal(route.running,true);
});

test('the coastal wheel cue is bounded to one lap and starts and ends at rest',()=>{
  const wave=streetCue('coast');
  assert.equal(wave.length,coastSeconds*rate);
  assert.equal(wave[0],0);
  assert.ok(Math.abs(wave.at(-1))<.01);
  assert.ok(wave.every(v=>Math.abs(v)<.59));
});

test('standing during travel resets the actual scenery and stops animation',t=>{
  const original=globalThis.document;
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
  const context=new Proxy({},{get:()=>()=>context});
  globalThis.document={createElement:()=>({getContext:()=>context})};
  const scene=new Scene();
  const room=buildRoom(scene,null,()=>{});
  room.rain.set(false);
  room.update(0);
  room.seatChanged(false);
  const rest=scene.children.map(obj=>obj.position.z);
  room.journey.seek(.365);
  assert.notDeepEqual(rest,scene.children.map(obj=>obj.position.z));
  room.journey.toggle(false);
  room.seatChanged(false);
  assert.deepEqual(rest,scene.children.map(obj=>obj.position.z));
  assert.equal(room.animate(performance.now()),false);
  room.dispose();
});
