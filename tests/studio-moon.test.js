import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Raycaster, Euler } from 'three';
import { createTargets } from '../src/studio/walk.js';
import { move } from '../src/studio/layout.js';
import { arrival, crossing, moon, closedCoach, validMoonPose, onPier, pierPoints, createMoonRide,
  moonAction, lineFrames, skyFrames, railFrame, trackLength } from '../src/studio/moonLayout.js';

test('only an open door gives access to the pier, all map positions have sound footing',()=>{
  const {pick}=createTargets(moon);
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(moon.presets)){
    const outside=pierPoints.includes(id);
    assert.equal(onPier({x,z}),outside,id);
    assert.equal(validMoonPose({x,z},arrival-.001),!outside,id);
    assert.ok(validMoonPose({x,z},arrival),id);
    const look=new Vector3(0,0,-1).applyEuler(new Euler(pitch,yaw,0,'YXZ'));
    const expected={start:'lever',nose:'',view:'',return:'gate'}[id]??id;
    assert.equal(pick(new Raycaster(new Vector3(x,1.51,z),look)),expected,id);
  }
  const pos={x:0,z:0};
  move(pos,7,0,closedCoach);
  assert.equal(onPier(pos),false);
  move(pos,5,0,moon);
  assert.equal(onPier(pos),true);
  move(pos,0,-2,moon);
  move(pos,-7,0,moon);
  assert.ok(pos.x>1.5);
  move(pos,0,2,moon);
  move(pos,-4,0,moon);
  assert.equal(onPier(pos),false);
});
test('either aisle leads past the lever to the front glass',()=>{
  for(const s of [-1,1]){
    const pos={x:0,z:1.175};
    move(pos,s*.554,0,closedCoach);
    move(pos,0,-7,closedCoach);
    assert.ok(pos.z<-5);
    assert.ok(validMoonPose(pos,.1));
  }
});
test('the vehicle stops before doors slide and does not move during the whale crossing',()=>{
  assert.deepEqual(railFrame(0),{distance:0,sky:0,open:0});
  assert.equal(railFrame(.68).distance,trackLength);
  assert.equal(railFrame(.68).open,0);
  for(const t of [arrival,.802,crossing,1])assert.deepEqual(railFrame(t),{distance:trackLength,sky:1,open:1});
  let frame,reported;
  const train=createMoonRide(t=>{frame=t;},(...args)=>{reported=args;});
  for(const stop of [arrival,crossing,1,crossing]){
    train.toggle(false);
    assert.equal(train.running,true);
    train.advance(performance.now()+38000);
    assert.equal(frame,stop);
    assert.deepEqual(reported,[stop,false]);
    train.advance(performance.now()+90000);
    assert.equal(frame,stop);
  }
});
test('motion reduction visits stills in order, a paused crossing keeps its position',()=>{
  let frame;
  const train=createMoonRide(t=>{frame=t;});
  for(const mark of [.13,...lineFrames.map(f=>f.at),...skyFrames.map(f=>f.at),1,.802]){
    train.toggle(true);
    assert.equal(frame,mark);
    assert.equal(train.running,false);
  }
  assert.equal(moonAction(train.position,false,true),'看星鲸');
  train.toggle(false);
  train.advance(performance.now()+310);
  train.toggle(false);
  const held=frame;
  assert.ok(held>.802&&held<crossing);
  train.advance(performance.now()+61000);
  assert.equal(frame,held);
  train.toggle(false);
  train.advance(Infinity);
  assert.equal(train.running,false);
  assert.equal(frame,held);
  train.seek(NaN);
  assert.equal(frame,0);
});

test('guided movement curves around the handle and through the doorway with valid stops',()=>{
  for(const [from,to] of [['start','nose'],['nose','start'],['start','view'],['gate','view'],['bell','view'],['view','start']]){
    const [,x,z]=moon.presets[from];
    const [,tx,tz]=moon.presets[to];
    const path=moon.approach(to,{x,z});
    const t=onPier({x})||onPier({x:tx})?arrival:.2;
    for(let i=0;i<=1000;i++){
      const p=path.point(i/1000);
      assert.ok(validMoonPose(p,t),from+' to '+to+' at '+i);
    }
    assert.ok(Math.hypot(path.point(0).x-x,path.point(0).z-z)<.001);
    assert.ok(Math.hypot(path.point(1).x-tx,path.point(1).z-tz)<.001);
  }
  assert.equal(moon.approach('nose',{x:1,z:.2}),null);
});
