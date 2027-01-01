import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Raycaster, Euler } from 'three';
import { createTargets } from '../src/studio/walk.js';
import { move } from '../src/studio/layout.js';
import { port,inSquare,players,curtain,createRoll,bandMask,bit } from '../src/studio/portLayout.js';
import { castPicker } from '../src/studio/port.js';

test('the street, shops, front row and quay all have navigable map positions and aim at the advertised object',()=>{
  const {pick}=createTargets(port);
  for(const [id,[,x,z,yaw,pitch]] of Object.entries(port.presets)){
    assert.ok(inSquare({x,z}),id);
    const direction=new Vector3(0,0,-1).applyEuler(new Euler(pitch,yaw,0,'YXZ'));
    const ray=new Raycaster(new Vector3(x,1.51,z),direction);
    const expected={start:'dial',front:'dial',portrait:'lensBox',alley:'lights'}[id]??id;
    assert.equal(pick(ray),expected,id);
  }
  const p={x:0,z:7.32};
  move(p,0,-30,port);
  assert.equal(p.z,port.bounds[2]);
  move(p,0,30,port);
  assert.equal(p.z,port.bounds[3]);
  for(const [x,z] of [[-5.46,-.79],[5.32,1.34],[4.62,5.68]]){
    const p={x:0,z};
    move(p,x,0,port);
    assert.ok(inSquare(p));
    assert.ok(Math.abs(x-p.x)>.22);
  }
});

test('clock leaves intercept interactions before opening, then each toy is independently selectable',()=>{
  const cast=castPicker();
  const {pick}=createTargets(port);
  for(const spot of ['start','front']){
    const [,x,z]=port.presets[spot];
    const origin=new Vector3(x,1.51,z);
    for(const player of players){
      const target=new Vector3(player.x,player.y+1.46,player.z);
      const rc=new Raycaster(origin,target.sub(origin).normalize());
      assert.equal(pick(rc),'dial');
      assert.equal(cast(rc.ray,false),'dial');
      assert.equal(cast(rc.ray,true),player.id);
    }
    const offAxis=new Raycaster(origin,new Vector3(1,0,0));
    assert.equal(cast(offAxis.ray,true),'');
  }
  assert.equal(bandMask(players.map(t=>t.id)),15);
  assert.equal(bandMask(['drums','bass']),bit('drums')|bit('bass'));
});

test('reversing a half open show does not rewind or allow a delayed frame to overshoot',()=>{
  const show=curtain();
  show.set(true,400);
  assert.equal(show.advance(1710),.5);
  show.set(false,1710);
  assert.equal(show.advance(1710),.5);
  assert.equal(show.advance(2365),.25);
  show.set(true,2365);
  assert.equal(show.advance(6000),1);
  assert.equal(show.moving,false);
  show.set(false,7111);
  assert.equal(show.advance(Infinity),0);
  show.set(true,8000);
  assert.equal(show.advance(Infinity),1);
  assert.equal(show.moving,false);
});

test('rapid scene changes continue at the visible spot, wrap and settle immediately for the shutter',()=>{
  const roll=createRoll();
  roll.choose(1,false,0);
  assert.equal(roll.advance(493),true);
  assert.equal(roll.offset(0),-.5);
  assert.equal(roll.offset(1),.5);
  roll.choose(2,false,493);
  roll.advance(493);
  assert.equal(roll.offset(0),-.5);
  assert.equal(roll.offset(1),.5);
  assert.equal(roll.advance(Infinity),false);
  assert.equal(roll.offset(2),0);
  roll.choose(0,false,2000);
  roll.advance(2493);
  assert.equal(roll.offset(2),-.5);
  assert.equal(roll.offset(0),.5);
  roll.choose(1,true,2600);
  assert.equal(roll.advance(2600),false);
  assert.equal(roll.offset(1),0);
});
