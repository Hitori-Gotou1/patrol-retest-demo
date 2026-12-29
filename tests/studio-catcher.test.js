import test from 'node:test';
import assert from 'node:assert/strict';
import { clawPose, grabTime, playCatcher, readShelf, spot, toys, writeShelf } from '../src/studio/catcher.js';
import { buildMachine } from '../src/studio/craneModel.js';

function machine(t,reduced=false){
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const shelf={owned:[],bed:-1};
  const game=playCatcher(shelf,()=>true,()=>{},reduced);
  return {game,shelf,wait(ms){now+=ms;},tick(ms,mode=reduced){
    while(ms>150){game.tick(now+=150,mode);ms-=150;}
    return game.tick(now+=ms,mode);
  }};
}

test('a queued grab finishes its move, holds the target and ignores background time',t=>{
  const {game,shelf,tick,wait}=machine(t);
  game.choose(1);game.action('grab');game.choose(5);game.portrait(3);
  assert.equal(game.status().busy,true);
  tick(120);
  assert.equal(game.status().view,'pick');
  tick(153);
  assert.equal(game.status().view,'catch');
  assert.equal(game.frame().pose.z,spot(1).z);
  tick(702);
  assert.equal(game.frame().pose.bottom,spot(1).y);
  const suspended=game.frame();
  wait(40000);game.resume();tick(0);
  assert.deepEqual(game.frame(),suspended);
  tick(480);
  assert.equal(game.frame().pose.grip,1);
  assert.ok(game.frame().pose.bottom>spot(1).y);
  assert.deepEqual(shelf.owned,[]);
  tick(grabTime);
  assert.equal(game.status().view,'prize');
  assert.deepEqual(shelf.owned,[1]);
  assert.equal(tick(450),false);
  game.action('bed');
  assert.equal(shelf.bed,1);
  game.action('back');
  game.choose(1);
  game.action('grab');
  tick(300);
  assert.equal(game.status().view,'catch');
  assert.equal(tick(20,true),false);
  assert.deepEqual(shelf.owned,[1]);
  game.action('bed');
  assert.equal(shelf.bed,-1);
});

test('select and immediately grab announces the descent before showing the prize',t=>{
  const {game,wait,tick}=machine(t);
  const states=[];
  game.notify=s=>states.push(s.view);
  game.choose(0);
  game.action('grab');
  wait(5000);tick(1);tick(120);
  assert.equal(states.at(-1),'catch');
  assert.equal(game.frame().pose.grip,0);
  wait(3000);tick(1);
  assert.equal(game.frame().view,'catch');
  tick(grabTime);
  assert.equal(states.at(-1),'prize');
});

test('all six are obtainable without motion and can be revisited without another play',t=>{
  const {game,shelf,tick}=machine(t,true);
  game.portrait(1.7);
  assert.equal(game.status().selected,4);
  game.action('side');assert.equal(tick(1),false);
  assert.equal(game.frame().side,1);
  for(let i=0;i<6;i++){
    game.portrait(i);
    game.action('grab');
    assert.equal(game.frame().rise,1);
    assert.equal(game.frame().view,'prize');
    assert.equal(tick(8000),false);
    game.action('back');
  }
  assert.deepEqual(shelf.owned,[0,1,2,3,4,5]);
  game.portrait(3);game.spin(-1.13);
  assert.equal(game.frame().angle,-1.13);
  game.action('front');assert.equal(game.frame().angle,0);
  game.action('bed');
  game.portrait(2);
  assert.equal(shelf.bed,3);
  assert.equal(game.status().view,'prize');
  game.action('bed');assert.equal(shelf.bed,2);
});

test('local collection ignores malformed IDs, keeps earned prizes, and tolerates blocked storage',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  });
  let value=JSON.stringify({bed:1,owned:[4,2,2,9,1.5,'3',null]});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>value,setItem:(_,data)=>{value=data;}
  }});
  assert.deepEqual(readShelf(),{bed:-1,owned:[4,2]});
  assert.ok(writeShelf({bed:3,owned:[3]}));
  assert.deepEqual(readShelf(),{bed:3,owned:[4,2,3]});
  value='not json';
  assert.deepEqual(readShelf(),{bed:-1,owned:[]});
  Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('blocked');}});
  const game=playCatcher(readShelf(),writeShelf,()=>{},true);
  game.action('grab');game.action('bed');
  assert.equal(game.status().temporary,true);
  assert.equal(game.status().bed,4);
});

test('six finite single-mesh prizes fit their stands and clear both shelves in transit',t=>{
  const ctx=new Proxy({}, {get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document;});
  const {root,pose,dolls}=buildMachine();
  const meshes=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    meshes.add(o);
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  });
  assert.ok(meshes.size<40);
  assert.equal(dolls.length,6);
  dolls.forEach((toy,i)=>{
    toy.geometry.computeBoundingBox();
    const bb=toy.geometry.boundingBox;
    assert.ok(bb.max.y<=toys[i].height);
    assert.ok(bb.min.x>=-128&&bb.max.x<=128);
    for(let elapsed=0;elapsed<=grabTime;elapsed+=20){
      const p=clawPose(i,elapsed);
      if(p.bottom>spot(i).y)assert.equal(p.grip,1);
      if(elapsed>=1800)assert.ok(p.bottom>=spot(1).y+toys[1].height);
      pose({selected:i,view:'catch',pose:p});
      assert.equal(toy.position.y,p.bottom);
    }
  });
  root.traverse(o=>{if(o.isMesh)assert.ok(meshes.has(o));});
});
