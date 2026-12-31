import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Raycaster, Euler } from 'three';
import { createTargets } from '../src/studio/walk.js';
import { move } from '../src/studio/layout.js';
import { createDive, depthAt, dive, diveAction, diveFrames, validDivePose } from '../src/studio/diveLayout.js';

test('pilot can walk to the front glass and use each instrument with the reticle',()=>{
  const {pick}=createTargets(dive);
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(dive.presets)){
    assert.ok(validDivePose(x,z),id);
    const origin=new Vector3(x,1.51+dive.stageY(z),z);
    const look=new Vector3(0,0,-1).applyEuler(new Euler(pitch,yaw,0,'YXZ'));
    assert.equal(pick(new Raycaster(origin,look)),({start:'ballast',glass:'trainDoor'})[id]??id,id);
  }
  const pos={x:0,z:1.12};
  move(pos,0,-8,dive);
  assert.ok(pos.z<-.95&&validDivePose(pos.x,pos.z));
  move(pos,6,0,dive);
  move(pos,0,9,dive);
  assert.ok(validDivePose(pos.x,pos.z));
  assert.ok(!validDivePose(0,-1.6));
  assert.ok(!validDivePose(1.64,1.52));
});

test('each signal waits for the pilot, even if a frame takes longer than the entire crossing',()=>{
  let frame,reported;
  const sub=createDive(at=>{frame=at;},(...args)=>{reported=args;});
  for(const stop of [.4,.76,1,0]){
    sub.toggle(false);
    assert.equal(sub.running,true);
    sub.advance(performance.now()+90000);
    assert.equal(frame,stop);
    assert.deepEqual(reported,[stop,false,false]);
    sub.advance(performance.now()+180000);
    assert.equal(frame,stop);
  }
  assert.deepEqual([0,.2,.4,.76,1].map(depthAt),[12,66,120,120,120]);
});

test('a pause and a photo can retain ascent without ever running the train backwards',()=>{
  let frame;
  const sub=createDive(t=>{frame=t;});
  sub.seek(1);
  sub.toggle(false);
  sub.advance(performance.now()+2300);
  assert.ok(frame>0&&frame<.4);
  sub.toggle(false);
  const held=frame;
  assert.equal(sub.rising,true);
  assert.equal(diveAction(held,false,false,true),'上浮');
  sub.advance(performance.now()+60000);
  assert.equal(frame,held);
  sub.seek(held,true);
  sub.toggle(false);
  sub.advance(Infinity);
  assert.equal(sub.running,false);
  assert.equal(sub.rising,true);
  sub.toggle(false);
  sub.advance(performance.now()+5500);
  assert.ok(frame<held);
  sub.seek(.66,true);
  assert.equal(sub.rising,false);
  sub.seek(NaN);
  assert.equal(frame,0);
});

test('reduced motion and the shutter use exact stills without starting a render loop',()=>{
  const sub=createDive(()=>{});
  for(const stop of [.16,.4,.532,.76,.88,1,0]){
    sub.toggle(true);
    assert.equal(sub.running,false);
    assert.equal(sub.position,stop);
  }
  for(const {at} of diveFrames){
    sub.seek(at);
    assert.equal(sub.position,at);
  }
  sub.seek(.71);
  sub.toggle(true);
  assert.equal(sub.position,.76);
  assert.equal(diveAction(.4,false,false,false),'接车进站');
  assert.equal(diveAction(.76,false,false,false),'发车送行');
});

test('forward and return approaches stay in the aisle and arrive at the exact photo positions',()=>{
  for(const [from,to] of [['start','glass'],['glass','start']]){
    const [,x,z]=dive.presets[from];
    const [,tx,tz]=dive.presets[to];
    const route=dive.approach(to,{x,z});
    for(let i=0;i<=20;i++){
      const a=route.point(i/20);
      assert.ok(validDivePose(a.x,a.z));
    }
    assert.ok(Math.abs(route.point(1).x-tx)+Math.abs(route.point(1).z-tz)<1e-9);
  }
  assert.equal(dive.approach('glass',{x:1.55,z:2.1}),null);
  assert.equal(dive.approach('lights',{x:0,z:0}),null);
});
