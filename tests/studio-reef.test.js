import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, Raycaster } from 'three';
import { createTargets } from '../src/studio/walk.js';
import { move } from '../src/studio/layout.js';
import { createTide, reef, onWalkway, species, stations } from '../src/studio/reefLayout.js';
import { createReefBook, surveyCrop } from '../src/studio/reefBook.js';

test('reef map destinations are walkable and the consoles, light and lift are reachable',()=>{
  const {pick}=createTargets(reef);
  for(const [,x,z] of Object.values(reef.presets))assert.ok(onWalkway(x,z));
  for(const id of Object.keys(reef.items)){
    const [x,z]=reef.items[id];
    const start=new Vector3(x*.65,1.51,z*.75);
    const target=new Vector3(x,id==='lights'?1.12:1.16,z);
    assert.ok(onWalkway(start.x,start.z));
    assert.equal(pick(new Raycaster(start,target.sub(start).normalize())),id);
  }
  for(const [,x,z] of stations){
    const player={x:0,z:Math.max(reef.bounds[2],z)};
    move(player,x,0,reef);
    assert.ok(onWalkway(player.x,player.z));
    assert.ok(!onWalkway(x,player.z));
  }
  const centre={x:0,z:3};
  move(centre,0,-90,reef);
  assert.equal(centre.z,reef.bounds[2]);
  assert.deepEqual(species.map(f=>f.id),stations.map(s=>s[0]));
});

test('one tide has a finite end and the shutter holds the painted frame',()=>{
  let frame,reported;
  const tide=createTide(t=>{frame=t;},(at,moving)=>{reported=[at,moving];});
  tide.toggle(false);
  assert.equal(tide.running,true);
  tide.advance(performance.now()+1800);
  assert.ok(frame>.09&&frame<.15);
  const at=frame;
  tide.seek(at);
  tide.advance(performance.now()+9000);
  assert.equal(frame,at);
  assert.deepEqual(reported,[at,false]);
  tide.toggle(false);
  tide.advance(performance.now()+19000);
  assert.deepEqual(reported,[1,false]);
  assert.equal(frame,1);
  tide.toggle(false);
  assert.deepEqual(reported,[0,true]);
  tide.advance(Infinity);
  assert.deepEqual(reported,[0,false]);
});

test('reduced motion advances one still per command, including after a manual exposure',()=>{
  const tide=createTide(()=>{});
  tide.seek(.17);
  for(const value of [.25,.5,.75,1,.25]){
    tide.toggle(true);
    assert.equal(tide.running,false);
    assert.equal(tide.position,value);
  }
});

test('the guide reads only local JPEG previews and handles unavailable storage',async t=>{
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const reset=()=>{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;};
  t.after(reset);
  const storage=new Map([
    ['hitori:studio:reef:clown','data:image/jpeg;base64,QUJD'],
    ['hitori:studio:reef:other','data:image/jpeg;base64,QUJD'],
    ['hitori:studio:reef:ray','https://example.org/'],
    ['hitori:studio:reef:shark','data:image/jpeg;base64,'+'A'.repeat(420000)]
  ]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)}});
  const log=createReefBook();
  log.load();
  assert.equal(log.count,1);
  assert.equal(log.temporary,false);
  await assert.rejects(log.add({reef:true,subject:'other'}));
  log.remove('clown');
  assert.equal(log.count,0);
  assert.equal(storage.size,3);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error();}});
  const blocked=createReefBook();
  blocked.load();
  assert.equal(blocked.temporary,true);
});

test('a vertical print follows the animal and leaves room for the tail or streamers',()=>{
  const portrait=(id,y)=>surveyCrop(390,844,id,{x:.43,y});
  assert.ok(portrait('ray',.52)[1]<portrait('shark',.52)[1]);
  assert.ok(portrait('shark',.52)[1]<portrait('jelly',.52)[1]);
  for(const {id} of species)for(const [w,h] of [[390,844],[1440,900],[1920,1080]]){
    for(const v of [.05,.5,.94]){
      const [x,y,width,height]=surveyCrop(w,h,id,{x:v,y:v});
      assert.ok(x>=0&&y>=0&&x+width<=w&&y+height<=h);
      assert.ok(x<=w*v&&x+width>=w*v&&y<=h*v&&y+height>=h*v);
      assert.equal(width/height,1.5);
    }
  }
});

test('only narrow shark presets back away from the glass for the near tail stroke',()=>{
  for(const id of Object.keys(reef.presets)){
    const [,x,z,yaw,pitch]=reef.presets[id];
    for(const aspect of [375/876,390/844,320/568,1,1.34,1.6]){
      const player={x,z,yaw,pitch};
      reef.frameView(id,player,aspect);
      assert.ok(onWalkway(player.x,player.z));
      if(id==='shark'&&aspect<1.45)assert.ok(player.z>z);
      else assert.deepEqual(player,{x,z,yaw,pitch});
    }
  }
});

test('both side panels fit the lift view while the centre reticle still returns to the ship',()=>{
  const {pick}=createTargets(reef);
  for(const aspect of [390/844,320/568,360/900,1440/900]){
    const [,x,z,yaw,pitch]=reef.presets.hatch;
    const p={x,z,yaw,pitch};
    reef.frameView('hatch',p,aspect);
    assert.ok(onWalkway(p.x,p.z));
    const eye=new Vector3(p.x,1.51,p.z);
    assert.equal(pick(new Raycaster(eye,new Vector3(0,Math.sin(p.pitch),Math.cos(p.pitch)))),'hatch');
    for(const item of [reef.items.sub,reef.items.lights]){
      const [cx,cz,w,d]=item;
      const halfWidth=Math.min(aspect*Math.tan(103*Math.PI/360),Math.max(reef.minHalfWidth,aspect*Math.tan(27*Math.PI/180)));
      assert.ok((cz-d/2-p.z)*halfWidth>Math.abs(cx)+w/2);
    }
  }
});
