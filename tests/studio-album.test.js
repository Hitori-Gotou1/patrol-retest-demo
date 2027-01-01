import test from 'node:test';
import assert from 'node:assert/strict';
import { createAlbum, photoScene } from '../src/studio/album.js';
import { home } from '../src/studio/homeLayout.js';
import { stage } from '../src/studio/layout.js';

function privateAlbum(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
  Object.defineProperty(globalThis,'indexedDB',{
    configurable:true, get() { throw new Error('storage denied'); }
  });
  const album = createAlbum();
  t.after(() => {
    album.dispose();
    if (original) Object.defineProperty(globalThis,'indexedDB',original);
    else delete globalThis.indexedDB;
  });
  return album;
}

function photo() {
  return {
    home:true, rain:true, open:false, look:1, zoom:1.5, label:'海边雨夜',
    pose:{x:0,z:0,yaw:-.2,pitch:.4,seated:false},
    blob:new Blob(['png'],{type:'image/png'})
  };
}

test('a private window holds six distinct shots, with no overwrite or stale deletion', async t => {
  const album = privateAlbum(t);
  assert.equal(album.load(),album.load());
  const input = {...photo(),slot:5,url:'unused',stamp:'unused'};
  const first = album.pin(input);
  input.pose.x = 1;
  assert.equal(album.busy.value,true);
  const items = await Promise.all([first,...Array.from({length:6},() => album.pin(photo()))]);
  assert.equal(album.busy.value,false);
  assert.equal(album.temporary.value,true);
  assert.equal(items[0].pose.x,0);
  assert.match(items[0].url,/^blob:/);
  assert.notEqual(items[0].stamp,'unused');
  assert.equal(items[6],null);
  assert.deepEqual(album.photos.value.map(p=>p.slot),[0,1,2,3,4,5]);
  assert.equal(await album.remove(items[2]),true);
  const replacement = await album.pin(photo());
  assert.equal(replacement.slot,2);
  assert.notEqual(replacement.stamp,items[2].stamp);
  assert.equal(await album.remove(items[2]),false);
  assert.equal(album.photos.value[2],replacement);
  assert.equal(album.photos.value[3].url,items[3].url);
  await assert.rejects(fetch(items[2].url));
  album.dispose();
  await assert.rejects(fetch(replacement.url));
  assert.equal(await album.pin(photo()),null);
  assert.equal(album.photos.value.length,0);
});

test('album snapshots validate room, lens, and position before restoring a view', async t => {
  const album = privateAlbum(t);
  const input = photo();
  for (const bad of [
    {pose:null}, {zoom:0}, {zoom:2.6}, {look:2}, {home:false,look:3},
    {blob:new Blob(['x'],{type:'image/svg+xml'})}, {blob:new Blob([],{type:'image/png'})},
    ...[{x:9},{z:NaN},{yaw:Infinity},{pitch:1.18},{seated:'nook'}].map(change=>({pose:{...input.pose,...change}}))
  ]) assert.equal(await album.pin({...input,...bad}),null);
  const nook = await album.pin({...input,open:true,pose:{...home.nook,seated:'nook'}});
  assert.equal(nook.pose.seated,'nook');
  const sofa = await album.pin({...input,home:false,look:2,zoom:2.5,pose:{...stage.seat,seated:true}});
  assert.equal(sofa.pose.seated,true);
});

test('leaving before initial load never creates new URL handles', async t => {
  const album = privateAlbum(t);
  const first = album.pin(photo());
  album.dispose();
  assert.equal(await first,null);
  assert.equal(album.photos.value.length,0);
});

test('street photos remember the selected disc but never resume playback',async t=>{
  const album=privateAlbum(t);
  const input={...photo(),home:false,street:true,look:0,
    pose:{x:-4.35,z:-.6,yaw:0,pitch:-.04,seated:false}};
  const selected=await album.pin({...input,disc:2,listening:2});
  assert.equal(selected.disc,2);
  assert.ok(!('listening' in selected));
  for(const disc of [undefined,-1,3,'1']){
    assert.equal((await album.pin({...input,disc})).disc,0);
  }
});

test('camera recall preserves the print format and defaults older or invalid entries to native', async t => {
  const album=privateAlbum(t);
  for(const format of ['1:1','3:4','16:9',undefined,'constructor',['3:4']]){
    const item=await album.pin({...photo(),format});
    assert.equal(item.format,['1:1','3:4','16:9'].includes(format)?format:'native');
    assert.equal(item.zoom,1.5);
  }
});

test('only street photos preserve the exact train position', async t => {
  const album = privateAlbum(t);
  const street = {...photo(), home:false, street:true, look:0};
  for (const train of [0, .417583648, 1]) {
    assert.equal((await album.pin({...street,train})).train, train);
  }
  assert.equal((await album.pin({...photo(),train:.5})).train, 0);
  assert.equal((await album.pin({...photo(),home:false,train:.5})).train, 0);
  assert.equal((await album.pin(street)).train, 0);
});

test('invalid train positions fall back to an empty track without losing the photo', async t => {
  const album = privateAlbum(t);
  for (const train of [-.01, 1.01, Infinity, NaN, '.5', true]) {
    const item = await album.pin({...photo(), home:false, street:true, look:0, train});
    assert.equal(item.train, 0);
  }
});

test('only valid goldfish clocks survive a street portrait, without unrelated fields', async t => {
  const album=privateAlbum(t);
  const shot={...photo(),home:false,street:true,look:0};
  const fish={time:5.75,age:2.04,drop:-.34,light:.8,sunset:true};
  const saved=await album.pin({...shot,fish:{...fish,extra:124}});
  assert.deepEqual(saved.fish,fish);
  assert.equal((await album.pin({...shot,fish,railway:true})).fish,null);
  assert.equal((await album.pin({...photo(),fish})).fish,null);
  assert.equal((await album.pin({...shot,fish:{...fish,age:Infinity}})).fish,null);
  assert.equal((await album.pin({...shot,fish:{...fish,drop:20}})).fish,null);
  assert.equal((await album.pin(shot)).fish,null);
});

test('only a seated home print with a valid slide can keep a shooting star', async t => {
  const album=privateAlbum(t);
  const nook={...photo(),projector:1,meteor:true,open:true,pose:{...home.nook,seated:'nook'}};
  const saved=await album.pin(nook);
  assert.equal(saved.meteor,true);
  assert.equal(saved.projector,1);
  const old=await album.pin({...photo(),open:true,pose:{...nook.pose,...home.previousNook}});
  assert.deepEqual(old.pose,{...nook.pose,...home.previousNook});
  assert.equal(old.projector,0);
  assert.equal((await album.pin({...nook,pose:{...nook.pose,x:2.3}})),null);
  const invalid=await album.pin({...nook,projector:'1'});
  assert.equal(invalid.projector,0);
  assert.equal(invalid.meteor,false);
  const standing=await album.pin({...photo(),projector:2,meteor:true});
  assert.equal(standing.projector,2);
  assert.equal(standing.meteor,false);
  const stagePhoto=await album.pin({...photo(),home:false,projector:1,meteor:true});
  assert.equal(stagePhoto.projector,0);
  assert.equal(stagePhoto.meteor,false);
});

test('the window keeps its aim and exposure only in a clear home scene', async t=>{
  const album=privateAlbum(t);
  const bay={style:3,x:666,slow:true};
  const input={...photo(),rain:false,bay};
  const saved=await album.pin(input);
  assert.deepEqual(saved.bay,bay);
  assert.notEqual(saved.bay,bay);
  for(const changes of [{rain:true},{home:false},{projector:1},{bay:{style:42}},{bay:undefined}]){
    const item=await album.pin({...input,...changes});
    assert.equal(item.bay,null);
  }
});

test('the pop-up photograph keeps a private set of eight pitches at home',async t=>{
  const album=privateAlbum(t);
  const park={notes:[0,0,1,0,4,3,0,2],phase:.81,seat:2,view:'ride',zoom:1.8,pitch:0,yaw:.3,night:true};
  const input={...photo(),park};
  const saved=await album.pin(input);
  assert.deepEqual(saved.park,park);
  park.notes[0]=4;
  assert.equal(saved.park.notes[0],0);
  for(const change of [{home:false},{park:{...park,seat:42}},{pose:{...home.seat,seated:true}}]){
    assert.equal((await album.pin({...input,...change})).park,null);
  }
});

test('only bedroom pictures keep a valid bedside plush reference',async t=>{
  const album=privateAlbum(t);
  for(const [home,plush,expected] of [[true,0,0],[true,5,5],[false,2,-1],[true,6,-1],[true,undefined,-1]]){
    assert.equal((await album.pin({...photo(),home,plush})).plush,expected);
  }
});

test('only home photos can lend a guitar finish to the viewfinder',async t=>{
  const album=privateAlbum(t);
  const original=photo();
  const custom=await album.pin({...original,guitar:35,plush:4});
  assert.equal(custom.guitar,35);
  assert.equal(custom.plush,4);
  for(const change of [{},{guitar:'1'},{guitar:36},{guitar:3,home:false},{guitar:9,home:false,street:true,look:0}]){
    assert.equal((await album.pin({...original,...change})).guitar,0);
  }
});

test('seaside photos restore only a valid passenger pose, not a moving platform', async t => {
  const {coast}=await import('../src/studio/coastLayout.js');
  const {photoScene}=await import('../src/studio/album.js');
  const album=privateAlbum(t);
  const shot={...photo(),home:false,coast:true,journey:.51,pose:{...coast.seat,seated:true}};
  const passenger=await album.pin(shot);
  assert.equal(photoScene(passenger),'coast');
  assert.equal(passenger.journey,.51);
  assert.equal((await album.pin({...shot,journey:NaN})).journey,0);
  assert.equal((await album.pin({...shot,journey:1.24})).journey,0);
  assert.equal((await album.pin({...shot,pose:photo().pose})).journey,0);
  assert.equal((await album.pin({...photo(),journey:.44})).journey,0);
  assert.equal(await album.pin({...shot,street:true}),null);
  assert.equal(await album.pin({...shot,home:true}),null);
  assert.equal(await album.pin({...shot,pose:{...shot.pose,x:-3}}),null);
});

test('the lighthouse stores a safe deck pose and boat frame without the private message',async t=>{
  const {lookout}=await import('../src/studio/capeLayout.js');
  const {photoScene}=await import('../src/studio/album.js');
  const album=privateAlbum(t);
  const shot={...photo(),home:false,cape:true,boat:{at:.59,out:true},pose:{...lookout,seated:false}};
  const saved=await album.pin({...shot,postcard:true,greeting:'private'});
  assert.equal(photoScene(saved),'cape');
  assert.deepEqual(saved.pose,shot.pose);
  assert.deepEqual(saved.boat,shot.boat);
  assert.ok(!('postcard' in saved)&&!('greeting' in saved));
  assert.equal(await album.pin({...shot,coast:true}),null);
  assert.equal(await album.pin({...shot,pose:{...shot.pose,z:7}}),null);
  assert.equal(await album.pin({...shot,pose:{...shot.pose,x:-1.25,z:-6.4}}),null);
  assert.deepEqual((await album.pin({...shot,boat:{at:NaN}})).boat,{at:0,out:false});
  assert.equal((await album.pin({...photo(),boat:shot.boat})).boat,null);
});

test('boat photos store a safe standing pose and a single passage time',async t=>{
  const {photoScene}=await import('../src/studio/album.js');
  const album=privateAlbum(t);
  const pose={x:0,z:-4.87,yaw:0,pitch:.072,seated:false};
  const shot={...photo(),home:false,voyage:true,pose,journey:.77};
  const saved=await album.pin({...shot,greeting:'private'});
  assert.equal(photoScene(saved),'voyage');
  assert.equal(saved.journey,.77);
  assert.deepEqual(saved.pose,pose);
  assert.equal(saved.boat,null);
  assert.ok(!('greeting' in saved));
  for(const change of [{cape:true},{coast:true},{street:true},{home:true}]){
    assert.equal(await album.pin({...shot,...change}),null);
  }
  for(const change of [{x:3},{z:1.03},{seated:true},{upper:true}]){
    assert.equal(await album.pin({...shot,pose:{...pose,...change}}),null);
  }
  assert.equal((await album.pin({...shot,journey:Infinity})).journey,0);
});

test('underwater prints keep the tide and animal without accepting land or ship poses',async t=>{
  const album=privateAlbum(t);
  const shot={...photo(),reef:true,home:false,rain:false,subject:'jelly',journey:.489,
    pose:{x:1.55,z:-.81,yaw:-Math.PI/2,pitch:.132,seated:false}};
  const entry=await album.pin(shot);
  assert.equal(entry.reef,true);
  assert.equal(entry.subject,'jelly');
  assert.equal(entry.journey,.489);
  for(const invalid of [{rain:true},{voyage:true},{pose:{...shot.pose,upper:true}},
    {pose:{...shot.pose,seated:true}},{pose:{...shot.pose,x:-2.08,z:-7.19}}]){
    assert.equal(await album.pin({...shot,...invalid}),null);
  }
  assert.equal((await album.pin({...shot,subject:'invented'})).subject,'');
});

test('submarine prints keep the signal, pose and direction and reject invalid combinations',async t=>{
  const album=privateAlbum(t);
  const shot={...photo(),home:false,rain:false,dive:true,journey:.76,rising:true,format:'16:9'};
  const kept=await album.pin(shot);
  assert.equal(photoScene(kept),'dive');
  assert.equal(kept.journey,.76);
  assert.equal(kept.rising,false);
  assert.equal(kept.format,'16:9');
  const up=await album.pin({...shot,journey:.29});
  assert.equal(up.rising,true);
  for(const patch of [{reef:true},{voyage:true},{rain:true},{pose:{...shot.pose,z:-1.6}},
    {pose:{...shot.pose,upper:true}},{pose:{...shot.pose,seated:true}}]){
    assert.equal(await album.pin({...shot,...patch}),null);
  }
});

test('a star train photo can only put the visitor on the platform after arrival',async t=>{
  const album=privateAlbum(t);
  const shot={...photo(),home:false,rain:false,moon:true,journey:.87,pose:{...photo().pose,x:5.52,z:-2.997}};
  const kept=await album.pin(shot);
  assert.equal(photoScene(kept),'moon');
  assert.equal(kept.journey,.87);
  assert.deepEqual(kept.pose,shot.pose);
  for(const patch of [{dive:true},{journey:.719},{journey:NaN},{rain:true},{pose:{...shot.pose,x:0,z:-3.17}},
    {pose:{...shot.pose,upper:true}},{pose:{...shot.pose,seated:true}}]){
    assert.equal(await album.pin({...shot,...patch}),null);
  }
});

test('a sky photo preserves flight, viewpoint and chimes, and rejects impossible combinations',async t=>{
  const album=privateAlbum(t);
  const pose={x:-12,z:6,yaw:2,pitch:-.05,seated:false,alt:24,beat:2.4,rings:5,front:true};
  const shot={...photo(),home:false,rain:false,soar:true,pose};
  const kept=await album.pin(shot);
  assert.equal(photoScene(kept),'soar');
  assert.deepEqual(kept.pose,pose);
  for(const fields of [{alt:31},{alt:NaN},{beat:-1},{beat:2*Math.PI},{rings:8},{rings:1.5},
    {front:1},{x:81,z:82},{upper:true},{seated:true}]){
    assert.equal(await album.pin({...shot,pose:{...pose,...fields}}),null);
  }
  for(const patch of [{moon:true},{dive:true},{home:true},{rain:true}]){
    assert.equal(await album.pin({...shot,...patch}),null);
  }
});

test('a clock port print stores the painted scene and cast separately from the live mixer',async t=>{
  const album=privateAlbum(t);
  const shot={...photo(),home:false,rain:false,open:true,port:{set:1,band:13}};
  const saved=await album.pin(shot);
  assert.equal(photoScene(saved),'port');
  assert.equal(saved.open,true);
  shot.port.set=2;
  assert.deepEqual(saved.port,{set:1,band:13});
  for(const port of [false,{}, {set:3,band:0},{set:1.3,band:5},{set:0,band:-1},{set:0,band:16},{set:1,band:NaN}]){
    assert.equal(await album.pin({...shot,port}),null);
  }
  for(const patch of [{rain:true},{moon:true},{soar:true},{home:true},
    {pose:{...shot.pose,x:-5.46,z:-.79}},{pose:{...shot.pose,seated:true}},{pose:{...shot.pose,upper:true}}]){
    assert.equal(await album.pin({...shot,...patch}),null);
  }
});
