import test from 'node:test';
import assert from 'node:assert/strict';
import { street } from '../src/studio/streetLayout.js';
import { move } from '../src/studio/layout.js';
import { streetCue, recordSide } from '../src/studio/streetSound.js';
import { renderPart } from '../src/studio/stems.worker.js';
import { createAlbum,photoScene } from '../src/studio/album.js';

test('the crossing connects the two stores, lane, counter exit and venue on foot',()=>{
  const stops=[...Object.values(street.presets).map(([,x,z])=>[x,z]),street.stand];
  const [,sx,sz]=street.presets.start;
  const pending=new Set(stops);
  const queue=[[0,0]],seen=new Set(['0,0']);
  for(const [i,j] of queue){
    const x=sx+i*.15,z=sz+j*.15;
    for(const point of pending){
      const dx=point[0]-x,dz=point[1]-z;
      if(Math.hypot(dx,dz)>.16)continue;
      const check={x,z};move(check,dx,dz,street);
      if(Math.hypot(check.x-point[0],check.z-point[1])<1e-6)pending.delete(point);
    }
    if(!pending.size)break;
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const key=[i+a,j+b].join();
      if(seen.has(key))continue;
      const next={x,z};move(next,a*.15,b*.15,street);
      if(Math.hypot(next.x-x-a*.15,next.z-z-b*.15)>1e-6)continue;
      seen.add(key);queue.push([i+a,j+b]);
    }
  }
  assert.deepEqual([...pending],[]);
  const p={x:0,z:sz};
  move(p,0,-25,street);
  assert.ok(p.z>-6.4&&p.z<-6);
  move(p,-6,0,street);
  assert.ok(p.x>-1.65);
});

test('B-SIDE can be entered and left through the doorway without a guide jump',()=>{
  const p={x:-5.09,z:5.65};
  function walkTo(x,z){
    move(p,x-p.x,z-p.z,street);
    assert.ok(Math.hypot(p.x-x,p.z-z)<1e-6,'blocked walking to '+[x,z]);
  }
  walkTo(-5.09,-.6);
  walkTo(-4.35,-.6);
  walkTo(-4.82,-1.9);
  walkTo(-5.09,-1.9);
  walkTo(-5.09,5.65);

  // The new opening must not make the front windows or furniture walkable.
  const window={x:-2.35,z:2};
  move(window,0,-4,street);
  assert.ok(window.z>0);
  const aisle={x:-4.35,z:-1.9};
  move(aisle,-3,0,street);
  assert.ok(aisle.x>=-5.51&&aisle.x<-5.39);
  move(aisle,6,0,street);
  assert.ok(aisle.x<=-2.71&&aisle.x>-2.83);
  const rear={x:-4.35,z:-.6};
  move(rear,0,-8,street);
  assert.ok(rear.z>=-3.17&&rear.z<-3.05);
});

test('eight-beat auditions use the exact stage samples and leave rests silent',()=>{
  const side=recordSide([5,0,4,3,2,3,2,1]);
  const {notes,rate}=renderPart('mic');
  assert.equal(side.length,rate*4);
  assert.deepEqual(side.slice(0,rate/2),notes[4]);
  assert.ok(side.slice(rate/2,rate).every(v=>v===0));
  assert.deepEqual(side.slice(-rate/2),notes[0]);
  for(const [name,duration] of [['train',6.2],['soda',.86]]){
    const cue=streetCue(name);
    assert.equal(cue.length,duration*rate);
    assert.ok(cue.some(sample=>Math.abs(sample)>.05));
    assert.ok(cue.every(sample=>Math.abs(sample)<.57));
    assert.equal(Math.abs(cue.at(-1)),0);
  }
});

test('album distinguishes the new location from both legacy rooms and restores a drink',async t=>{
  assert.equal(photoScene({home:false}),'stage');
  assert.equal(photoScene({home:true}),'home');
  const album=createAlbum();
  t.after(()=>album.dispose());
  const drink={home:false,street:true,open:false,look:0,rain:true,drink:2,zoom:1.3,
    pose:{...street.seat,seated:true},label:'夜街小雨',blob:new Blob(['PNG'],{type:'image/png'})};
  const shot=await album.pin(drink);
  assert.equal(photoScene(shot),'street');
  assert.equal(shot.drink,2);
  assert.equal(await album.pin({...drink,home:true}),null);
  assert.equal(await album.pin({...drink,street:false}),null);
});

test('the three serving trays agree with menu choices, including direct seating',async()=>{
  const {dishAt,seatX}=await import('../src/studio/sobaMenu.js');
  for(let seat=0;seat<3;seat++){
    assert.equal(street.seats[seat].x,seatX[seat]);
    const p={x:seatX[seat],z:street.stand[1]};
    move(p,0,.5,street);
    assert.ok(p.z>street.stand[1]);
    for(let index=0;index<3;index++){
      const trays=seatX.map((_,i)=>dishAt(index,seat,i));
      assert.equal(trays[seat],index);
      assert.equal(new Set(trays).size,3);
      for(const [s,other] of trays.entries()){
        assert.deepEqual(seatX.map((_,i)=>dishAt(other,s,i)),trays);
      }
    }
  }
});

test('a seated photo restores the dish and stool with the right can',async t=>{
  const album=createAlbum();
  t.after(()=>album.dispose());
  const photo={street:true,home:false,open:false,look:0,rain:true,drink:1,zoom:1,
    label:'夜街小雨',blob:new Blob(['PNG'],{type:'image/png'})};
  for(let stool=0;stool<3;stool++){
    const pose={...street.seats[stool],seated:true}, meal=(stool+1)%3;
    const shot=await album.pin({...photo,stool,meal,pose});
    assert.equal(shot.meal,meal);
    assert.equal(shot.stool,stool);
    assert.equal(shot.drink,1);
    assert.equal(await album.pin({...photo,pose,meal,stool:(stool+1)%3}),null);
  }
  const legacy=await album.pin({...photo,pose:{...street.seat,seated:true}});
  assert.equal(legacy.stool,1);
  assert.equal(legacy.meal,null);
});
