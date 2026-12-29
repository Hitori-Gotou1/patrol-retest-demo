import test from 'node:test';
import assert from 'node:assert/strict';
import {parts,plate,finishId,finishes,guardNames,metalNames,sweep,readSpec,saveSpec,validSpec} from '../src/studio/guitarSpec.js';
import { createTargets } from '../src/studio/walk.js';
import { home } from '../src/studio/homeLayout.js';
import { Raycaster,Vector3,Euler,Scene,Box3 } from 'three';
import { buildBench } from '../src/studio/guitarBench.js';

test('every finish/metal/guard set has a unique stable plate number',()=>{
  const ids=new Set();
  for(const paint of finishes.keys())for(const metal of metalNames.keys())for(const guard of guardNames.keys()){
    const id=finishId(paint,metal,guard);
    assert.deepEqual(parts(id),{paint,metal,guard});
    ids.add(plate(id));
  }
  assert.equal(ids.size,36);
  assert.equal(plate(0),'HC-001');
  assert.equal(plate(35),'HC-036');
  for(const bad of [-1,36,null,NaN,Infinity,[],{},false,'13',12.3])assert.equal(validSpec(bad),0);
});

test('a corrupt or disabled shelf leaves a usable black-and-gold guitar',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>previous?Object.defineProperty(globalThis,'localStorage',previous):delete globalThis.localStorage);
  let saved='not a number';
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(){return saved;},setItem(key,val){saved=val;}
  }});
  assert.equal(readSpec(),0);
  assert.equal(saveSpec(24),true);
  assert.equal(readSpec(),24);
  saved='"24"';
  assert.equal(readSpec(),0);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('private');}});
  assert.equal(readSpec(),0);
  assert.equal(saveSpec(21),false);
});

test('one stroke includes all crossed strings without playing a held string twice',()=>{
  assert.deepEqual(sweep(-1,2),[2]);
  assert.deepEqual(sweep(2,2),[]);
  assert.deepEqual(sweep(0,5),[1,2,3,4,5]);
  assert.deepEqual(sweep(5,0),[4,3,2,1,0]);
});

test('the guitar guide stop targets the instrument with both the reticle and the offset tap marker',()=>{
  const {pick}=createTargets(home);
  const [,x,z,yaw,pitch]=home.presets.guitar;
  const eye=new Vector3(x,1.51,z);
  const direction=new Vector3(0,0,-1).applyEuler(new Euler(pitch,yaw,0,'YXZ'));
  for(const ray of [direction,new Vector3(...home.anchors.guitar).sub(eye).normalize()]){
    assert.equal(pick(new Raycaster(eye,ray)),'guitar');
  }
});

test('one model returns to the stand on cancel and keeps a recalled finish temporary',t=>{
  const ctx=new Proxy({}, {get:(target,key)=>key==='canvas'?{width:800,height:960}:()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Path2D=class {};
  t.after(()=>{delete globalThis.document;delete globalThis.Path2D;});
  const room=new Scene(),rack=buildBench(room,home.items.guitar);
  const model=room.children[0].children[0];
  const bounds=new Box3().setFromObject(model);
  assert.ok(bounds.min.y>=0&&bounds.max.y<1.28);
  const meshes=new Set();
  model.traverse(o=>{
    if(!o.isMesh)return;
    meshes.add(o);
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  });
  assert.ok(meshes.size<30);
  const first=rack.open(()=>{},false);
  const viewport={x:0,y:0,width:390,height:460};
  first.fit(viewport);
  first.set(18);
  first.change('full');
  assert.equal(first.tick(performance.now(),false),true);
  assert.equal(first.tick(performance.now()+600,false),false);
  first.change('play');
  first.pluck(0);
  assert.equal(first.tick(performance.now(),false),true);
  assert.equal(first.tick(performance.now()+600,false),false);
  first.close();
  assert.equal(rack.current,0);
  const again=rack.open(()=>{},true);
  again.fit(viewport);
  again.change('play');
  again.pluck(2);
  assert.equal(again.tick(performance.now(),true),false);
  again.set(35);again.commit();again.close();
  assert.equal(rack.current,35);
  rack.decorate(8);
  assert.equal(rack.current,8);
  rack.decorate();
  assert.equal(rack.current,35);
  assert.equal(room.children[0].children[0],model);
  model.traverse(o=>{if(o.isMesh)assert.ok(meshes.has(o));});
  rack.dispose();
});
