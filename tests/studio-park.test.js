import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { lap, parkFrame, parkStart, startRide } from '../src/studio/parkState.js';
import { buildFairground, cabinAt } from '../src/studio/fairground.js';

const notes=[1,0,4,3,2,5,0,1];
test('park pictures limit camera, view, cabin and pitch indices and copy the draft',()=>{
  const shot=parkStart(notes),saved=parkFrame(shot);
  assert.deepEqual(shot,saved);
  assert.notEqual(shot.notes,notes);
  assert.notEqual(shot.notes,saved.notes);
  for(const patch of [{notes:[]},{notes:[...notes.slice(1),6]},{view:'__proto__'},{view:'roof'},
    {phase:1},{phase:-.5},{seat:8},{seat:3.14},{night:1},{pitch:NaN},{yaw:3},{zoom:2.2}]){
    assert.equal(parkFrame({...shot,...patch}),null);
  }
});

test('one circuit ends at the original place, including after pauses and background time',t=>{
  let now=0,ui;
  t.mock.method(performance,'now',()=>now);
  const ride=startRide(parkStart(notes),false,false,next=>{ui=next;});
  const tick=dt=>ride.advance(now+=dt,false);
  assert.equal(tick(525),true);
  assert.equal(ride.rise,.5);
  assert.equal(tick(525),false);
  ride.command('run');
  assert.ok(ui.running);
  assert.ok(tick(lap/4));
  ride.command('run');
  assert.ok(ui.paused);
  assert.equal(tick(5000),false);
  assert.equal(ride.state.phase,.25);
  ride.command(2);
  assert.equal(ui.view,'ride');
  assert.equal(ui.seat,2);
  ride.command('run');
  now+=60000;
  ride.resume();
  assert.equal(tick(lap/4),true);
  assert.equal(ride.freeze().phase,.5);
  assert.equal(tick(lap),false);
  ride.command('run');
  assert.equal(tick(lap/2),false);
  assert.equal(ride.state.phase,0);
  assert.equal(ui.running,false);
  ride.command('light');
  assert.ok(tick(310));
  assert.equal(ride.night,.5);
  ride.command('light');
  assert.equal(tick(311),false);
  assert.equal(ride.night,1);
  ride.command('close');
  assert.equal(tick(561),false);
  assert.equal(ride.closed,true);
});

test('reduced motion moves one cabin at a time and never runs unattended',t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const ride=startRide(parkStart(notes),false,true,()=>{});
  assert.equal(ride.rise,1);
  for(let i=1;i<=8;i++){
    ride.command('run');
    assert.equal(ride.advance(now+=15000,true),false);
    assert.equal(ride.state.phase,i%8/8);
  }
  for(const view of ['full','ride','horses']){
    ride.command(view);
    ride.pan(100,100);
    ride.zoom(16);
    assert.equal(ride.freeze().zoom,2);
    ride.pan(-100,-100);
    ride.zoom(.1);
    assert.equal(ride.freeze().zoom,1);
  }
  ride.command('close');
  assert.equal(ride.advance(now,true),false);
  assert.ok(ride.closed);
});

test('paper rides have finite geometry, upright cabins and stable meshes across a full turn',t=>{
  const ctx=new Proxy({}, {get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document;});
  const fair=buildFairground();
  fair.paint(notes);
  const geometry=new Set();
  fair.root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    geometry.add(mesh.geometry);
    for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
  });
  assert.ok(geometry.size<170);
  const v=new Vector3();
  for(let i=0;i<=40;i++){
    const phase=i/40;
    fair.arrange(phase,i%8,.85,1);
    fair.root.updateMatrixWorld(true);
    fair.cabins.forEach((car,index)=>{
      const p=cabinAt(index,phase);
      assert.ok(car.getWorldPosition(v).distanceTo(p)<.00001);
      assert.ok(p.y>57);
      assert.equal(car.rotation.z,0);
    });
    fair.root.traverse(mesh=>{if(mesh.isMesh)assert.ok(geometry.has(mesh.geometry));});
  }
});
