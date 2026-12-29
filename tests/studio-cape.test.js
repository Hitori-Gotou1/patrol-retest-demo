import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Raycaster, Vector2 } from 'three';
import { move } from '../src/studio/layout.js';
import { createTargets } from '../src/studio/walk.js';
import { cape, clearFooting, createPilot, crossing, lookout, passageFrame, vessel } from '../src/studio/capeLayout.js';
import { streetCue } from '../src/studio/streetSound.js';

test('the tower, postbox and guide light are accessible from the corresponding stops',()=>{
  const {pick}=createTargets(cape);
  const camera=new PerspectiveCamera(54,1.6,.035,62);
  const ray=new Raycaster();
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(cape.presets)){
    assert.ok(clearFooting(x,z,id==='deck'),id);
    if(id==='deck')continue;
    camera.position.set(x,1.51,z);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    ray.setFromCamera(new Vector2(),camera);
    assert.equal(pick(ray),({start:'tower',pier:''})[id]??id,id);
  }
});

test('the pier meets the tower steps and the gallery can be circled on foot',()=>{
  const p={x:0,z:10.78};
  move(p,0,-12,cape);
  move(p,-1.25,0,cape);
  move(p,0,-9,cape);
  assert.ok(p.z< -3.7&&p.z> -4.2);
  assert.ok(clearFooting(p.x,p.z,false));
  const u={...lookout};
  const [l,r,b,f]=cape.gallery.bounds;
  for(const [dx,dz,x,z] of [[0,-8,u.x,b],[-8,0,l,b],[0,8,l,f],[8,0,r,f],[0,-8,r,b]]){
    move(u,dx,dz,cape.gallery);
    assert.equal(u.x,x);
    assert.equal(u.z,z);
    assert.ok(clearFooting(x,z,true));
  }
  move(u,0,2,cape.gallery);
  move(u,-5,0,cape.gallery);
  assert.ok(u.x>0);
  assert.ok(!clearFooting(-1.25,-6.4,true));
});

test('pausing the inbound or outbound vessel freezes the actual painted frame',t=>{
  let now=1300,painted;
  t.mock.method(performance,'now',()=>now);
  const pilot=createPilot(at=>{painted=at;});
  pilot.signal(false);
  now+=crossing*250;
  assert.ok(pilot.advance(now));
  now+=32000;
  pilot.hold();
  assert.equal(painted,.25);
  assert.equal(pilot.running,false);
  pilot.signal(false);
  now+=crossing*750;
  assert.equal(pilot.advance(now),false);
  assert.deepEqual(pilot.frame,{at:1,out:true});
  pilot.signal(false);
  now+=crossing*125;
  pilot.advance(now);
  assert.equal(pilot.advance(Infinity),false);
  assert.deepEqual(pilot.frame,{at:.875,out:true});
  pilot.settle(pilot.frame);
  pilot.signal(false);
  now+=crossing*1000;
  assert.equal(pilot.advance(now),false);
  assert.deepEqual(pilot.frame,{at:0,out:false});
  assert.equal(painted,0);
});

test('reduced motion moves a single stop per signal without starting a clock',()=>{
  const pilot=createPilot(()=>{});
  for(const at of [.5,1,.5,0]){
    pilot.signal(true);
    assert.equal(pilot.running,false);
    assert.equal(pilot.frame.at,at);
  }
  for(const at of [null,1.1,-1,NaN,'0.5'])assert.deepEqual(passageFrame({at,out:true}),{at:0,out:false});
  assert.equal(vessel(0).wake,0);
  assert.equal(vessel(1).wake,0);
  for(let i=1;i<=100;i++)assert.ok(vessel(i/100).z>vessel((i-1)/100).z);
});

test('the short horn cue is bounded with silent endpoints',()=>{
  const signal=streetCue('horn');
  assert.ok(signal.some(v=>Math.abs(v)>.075));
  assert.ok(signal.every(v=>Math.abs(v)<.57));
  assert.equal(Math.abs(signal[0])+Math.abs(signal.at(-1)),0);
});
