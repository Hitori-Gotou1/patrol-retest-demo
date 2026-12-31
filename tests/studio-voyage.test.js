import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Raycaster, Vector2 } from 'three';
import { move } from '../src/studio/layout.js';
import { createTargets } from '../src/studio/walk.js';
import { voyage, createVoyage, course, moored, voyageSeconds, voyageFrames } from '../src/studio/voyageLayout.js';
import { streetCue } from '../src/studio/streetSound.js';

test('both helm aisles lead outside, and the chart, bell and wheel have clear lines of sight',()=>{
  const {pick}=createTargets(voyage);
  const camera=new PerspectiveCamera(54,1.6,.035,voyage.far);
  const ray=new Raycaster();
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(voyage.presets)){
    assert.ok(!voyage.obstacles.some(([a,c,w,d])=>Math.abs(x-a)<w/2+.22&&Math.abs(z-c)<d/2+.22),id);
    camera.position.set(x,1.51,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2(),camera);
    assert.equal(pick(ray),({start:'wheel',bell:'bell',chart:'chart'})[id]??'',id);
  }
  for(const side of [-1,1]){
    const p={x:0,z:2.76};
    move(p,side*1.01,0,voyage);
    move(p,0,-3.31,voyage);
    const stern={...p};
    move(stern,side*1.07,0,voyage);
    move(stern,0,5.23,voyage);
    move(stern,-side*2.08,0,voyage);
    assert.ok(Math.hypot(stern.x,stern.z-4.68)<.001);
    move(p,0,-1.69,voyage);
    move(p,-side*1.01,0,voyage);
    move(p,0,-2.63,voyage);
    assert.ok(Math.hypot(p.x,p.z+4.87)<.001);
    move(p,0,-10,voyage);
    assert.equal(p.z,voyage.bounds[2]);
  }
});

test('voyage waits at the bay, freezes the last painted frame, and replays just the whale',t=>{
  let now=1200,frame;
  t.mock.method(performance,'now',()=>now);
  const run=createVoyage(at=>{frame=at;});
  run.toggle(false);
  now+=voyageSeconds*240;
  run.advance(now);
  now+=5000;
  run.toggle(false);
  assert.equal(frame,.24);
  assert.equal(run.running,false);
  run.toggle(false);
  now+=45000;
  run.advance(now);
  assert.equal(frame,moored);
  assert.equal(run.running,false);
  now+=45000;
  run.advance(now);
  assert.equal(frame,moored);
  run.toggle(false);
  now+=voyageSeconds*230;
  run.advance(now);
  assert.equal(frame,.77);
  assert.equal(course(frame).show,.5);
  run.advance(Infinity);
  assert.equal(frame,.77);
  assert.equal(run.running,false);
  run.toggle(false);
  run.advance(now+=42000);
  assert.equal(frame,1);
  assert.equal(run.running,false);
  run.toggle(false);
  run.advance(now);
  assert.equal(frame,moored);
});

test('the motion preference exposes the same static views as the viewfinder',()=>{
  const run=createVoyage(()=>{});
  for(const stop of [voyageFrames[0].at,moored,voyageFrames[1].at,voyageFrames[2].at,1,.77]){
    run.toggle(true);
    assert.equal(run.position,stop);
    assert.equal(run.running,false);
  }
  for(const invalid of [null,NaN,Infinity,1.6,-.2]){
    run.seek(invalid);
    assert.equal(run.position,0);
  }
  for(const at of [moored,.77,1]){
    assert.equal(course(at).distance,46);
    assert.equal(course(at).speed,0);
  }
  const bell=streetCue('shipBell');
  assert.equal(Math.abs(bell[0])+Math.abs(bell.at(-1)),0);
  assert.ok(bell.every(n=>Math.abs(n)<.57)&&bell.some(n=>Math.abs(n)>.04));
});
