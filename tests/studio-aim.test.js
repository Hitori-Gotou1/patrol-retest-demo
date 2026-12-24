import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera, Raycaster, Vector2} from 'three';
import {stage} from '../src/studio/layout.js';
import {home} from '../src/studio/homeLayout.js';
import {street} from '../src/studio/streetLayout.js';
import {createTargets} from '../src/studio/walk.js';

function centre(layout, name){
  const [,x,z,yaw,pitch]=layout.presets[name];
  const camera=new PerspectiveCamera(54,1.6,.035,62);
  camera.position.set(x,1.51+layout.stageY(z),z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  camera.updateMatrixWorld();
  const ray=new Raycaster();
  ray.setFromCamera(new Vector2(),camera);
  return createTargets(layout).pick(ray);
}

test('guide stops aim directly at their object without a nearby-marker fallback',()=>{
  for(const [layout,other] of [[stage,{start:'drums',tapes:'box'}],[home,{start:'recorder'}],[street,{start:''}]]){
    for(const id of Object.keys(layout.presets)){
      assert.equal(centre(layout,id),other[id]??id,layout.presets[id][0]);
    }
  }
});

test('shop walls block the train while the alley display still opens the bin',()=>{
  const {pick}=createTargets(street);
  const ray=new Raycaster();
  ray.ray.direction.set(0,0,-1);
  ray.ray.origin.set(-3.5,4,4);
  assert.equal(pick(ray),null);
  ray.ray.origin.set(0,1.62,-2.1);
  ray.ray.direction.set(-1,0,0);
  assert.equal(pick(ray),'records');
});

test('both sides of the shop doorway, three jackets and deck are separate targets',()=>{
  const {pick}=createTargets(street);
  const ray=new Raycaster();
  function aim(from,to){
    ray.ray.origin.fromArray(from);
    ray.ray.direction.fromArray(to).sub(ray.ray.origin).normalize();
    return pick(ray);
  }
  const counter=[-4.35,1.51,-.6], outside=[-4.2,1.51,5.65];
  for(const id of ['night','shelf','last','turntable','entry']){
    assert.equal(aim(counter,street.anchors[id]),id);
  }
  assert.equal(aim(outside,street.anchors.entry),'entry');
  for(const id of ['binNight','binSea','binLast']){
    const [x,z]=street.items[id];
    assert.equal(aim(outside,[x,.986,z]),id);
  }
  assert.equal(aim(outside,street.anchors.records),'records');
  assert.equal(aim(outside,street.anchors.shelf),'records','the display intercepts the indoor jacket');
  assert.notEqual(aim(counter,street.anchors.train),'train');
  assert.notEqual(aim(counter,street.anchors.return),'return');
});

test('stool and bowl are picked together from the soba guide stop',()=>{
  const {pick}=createTargets(street);
  const ray=new Raycaster();
  const [,x,z]=street.presets.couch;
  ray.ray.origin.set(x,1.51,z);
  for(const id of ['cornerSeat','couch','lanternSeat']){
    const [cx]=street.anchors[id];
    for(const pos of [street.anchors[id],[cx,1.09,.22],[cx,1.52,.04]]){
      ray.ray.direction.fromArray(pos).sub(ray.ray.origin).normalize();
      assert.equal(pick(ray),id);
    }
  }
});
