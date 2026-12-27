import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createKit} from '../src/studio/kit.js';
import {fireworks} from '../src/studio/fireworks.js';
import {home} from '../src/studio/homeLayout.js';
import {bayFrame,centre,windowPoint,windowRoute} from '../src/studio/bay.js';

test('aim follows the ray into the bay, within the painted sky',()=>{
  const point=(x,z)=>windowPoint({origin:{x:0,z:0},direction:{x,z}});
  assert.equal(point(0,-1),768);
  assert.equal(point(.2,-1),1058);
  assert.equal(point(1,-1),1096);
  assert.equal(point(-1,-1),512);
  assert.equal(point(1,0),centre);
  assert.equal(point(1,1),centre);
  assert.deepEqual(bayFrame({style:0,x:NaN,slow:true}),{style:0,x:centre,slow:false});
  assert.deepEqual(bayFrame({style:1,x:9999,slow:1}),{style:1,x:1096,slow:false});
  for(const style of [null,undefined,-1,4,1.5,'3'])assert.equal(bayFrame({style}),null);
});

test('a firework sleeps after one launch, reuses its buffers and can be photographed later',t=>{
  let clock=0;
  t.mock.method(performance,'now',()=>clock);
  const ctx=new Proxy({}, {get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document;});
  const scene=new Scene();
  const show=fireworks(createKit(),scene);
  const lamp=scene.children.find(o=>o.isPointLight);
  const passes=()=>{
    const layers=[];
    scene.traverse(o=>{if(o.geometry?.isInstancedBufferGeometry)layers.push(o);});
    return layers;
  };
  show.set({style:0,x:centre});
  assert.equal(passes().length,0);
  const start={style:1,x:centre};
  show.set(start);
  const layers=passes();
  assert.equal(layers.length,2);
  const buffers=layers.map(o=>o.geometry.getAttribute('speed'));
  const {clock:time,exposure}=layers[0].material.uniforms;
  assert.ok(show.animate(0,false));
  clock=1840;
  show.set(start); // A room update must not restart the current launch.
  assert.ok(show.animate(clock,false));
  assert.equal(time.value,1.84);
  assert.ok(lamp.intensity>0);
  clock=4450;
  assert.equal(show.animate(clock,false),false);
  assert.equal(lamp.intensity,0);
  show.frame(true);
  assert.equal(show.animate(Infinity,false),false);
  assert.equal(time.value,2.62);
  assert.equal(exposure.value,1);
  assert.ok(lamp.intensity>0);
  show.frame(null);
  assert.equal(show.animate(clock,false),false);
  assert.equal(lamp.intensity,0);
  for(const style of [2,3,1,1]){
    show.set({style,x:512});
    assert.equal(show.animate(Infinity,true),false);
    assert.equal(time.value,style===2?2.21:1.84);
    assert.equal(exposure.value,0);
    assert.equal(passes().length,2);
    passes().forEach(({geometry},i)=>{
      assert.equal(geometry.getAttribute('speed'),buffers[i]);
      assert.ok(geometry.instanceCount>0&&geometry.instanceCount<=buffers[i].count);
    });
  }
  show.set(null);
  assert.equal(show.animate(clock,false),false);
  assert.equal(lamp.intensity,0);
});

test('the entrance and recorder have clear paths to the sill, with a blocked fallback',()=>{
  const [,sx,sz]=home.presets.window;
  for(const id of ['start','recorder']){
    const [,x,z]=home.presets[id];
    const route=windowRoute({x,z},home);
    assert.ok(route);
    assert.deepEqual(route.point(0),{x,z});
    const end=route.point(1);
    assert.ok(Math.hypot(end.x-sx,end.z-sz)<1e-6);
    for(let i=0;i<=200;i++){
      const p=route.point(i/200);
      for(const [cx,cz,w,d] of home.obstacles){
        assert.ok(Math.abs(p.x-cx)>=w/2+.22||Math.abs(p.z-cz)>=d/2+.22);
      }
    }
  }
  assert.equal(windowRoute({x:-1.2,z:1.45},home),null);
});
