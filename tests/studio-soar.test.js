import test from 'node:test';
import assert from 'node:assert/strict';
import { streetCue } from '../src/studio/streetSound.js';
import { atVista, islands, flightPose, validFlight, nearBell, nextIsland, createFlight, steer, skyLabel, soar } from '../src/studio/soarLayout.js';

test('each guided approach remains in the flight volume and arrives aligned',()=>{
  const p=flightPose('start'),route=createFlight();
  assert.equal(nearBell(p),undefined);
  for(const bell of islands){
    const target=nextIsland(p.rings,nearBell(p)?.id);
    assert.equal(target,bell.id);
    route.go(p,target,false,0);
    let n=0;
    while(route.advance(p,++n*29,false)){
      assert.equal(route.destination,target);
      assert.ok(validFlight(p));
      assert.ok(n<210);
    }
    assert.equal(route.destination,'');
    assert.equal(nearBell(p),bell);
    assert.equal(skyLabel(p),bell.name);
    assert.equal(nextIsland(p.rings,bell.id),bell.id);
    assert.ok(Math.abs(bell.x-p.x+34*Math.sin(p.yaw))<1e-6);
    assert.ok(Math.abs(bell.z-p.z+34*Math.cos(p.yaw))<1e-6);
    p.rings|=bell.bit;
  }
  const bay=nextIsland(p.rings);
  assert.equal(bay,'arch');
  route.go(p,bay,true);
  assert.equal(skyLabel(p),'望虹湾');
  assert.ok(atVista(p));
  p.yaw+=1;
  assert.ok(!atVista(p));
  assert.equal(route.destination,'');
  assert.equal(p.rings,7);
});

test('any island can be first, and a flight can be interrupted or completed instantly',()=>{
  const p={...flightPose('bloom'),front:true,rings:4},flight=createFlight();
  flight.go(p,'clock',false,0);
  flight.advance(p,1106,false);
  flight.cancel();
  const paused={...p};
  assert.equal(flight.advance(p,7433,false),false);
  assert.deepEqual(p,paused);
  flight.go(p,'mill',false,0);
  flight.advance(p,100,true);
  assert.equal(nearBell(p).id,'mill');
  assert.equal(nextIsland(p.rings|1,'mill'),'clock');
  soar.arrive('arch',p);
  assert.equal(p.rings,4);
  assert.equal(p.front,true);
});

test('manual steering preserves level flight near the horizon and clamps altitude and drift',()=>{
  const p=flightPose('start');
  steer(p,0,1,8);
  assert.equal(p.alt,11);
  assert.equal(p.z,52);
  p.pitch=1;
  for(let i=0;i<200;i++){
    steer(p,1,1,4);
    assert.ok(validFlight(p));
  }
  assert.equal(p.alt,30);
  p.pitch=-1.1;
  steer(p,0,1,130);
  assert.equal(p.alt,-5);
  assert.ok(validFlight(p));
  for(const id of Object.keys(soar.presets))assert.ok(validFlight(flightPose(id)));
});

test('the three glass impacts have distinct ringing tails and fade to silence',()=>{
  const impacts=islands.map(({id})=>streetCue('glass-'+id));
  for(const pcm of impacts){
    assert.ok(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<.4));
    assert.ok(pcm.some(v=>Math.abs(v)>.06));
    assert.ok(pcm.slice(-128).every(v=>Math.abs(v)<.001));
  }
  for(const [i,pcm] of impacts.entries()){
    const other=impacts[(i+1)%3];
    assert.ok(pcm.slice(5000,5300).some((v,j)=>Math.abs(v-other[j+5000])>.01));
  }
});
