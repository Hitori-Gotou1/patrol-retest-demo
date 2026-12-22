import * as T from 'three';
import { buildRoom } from './room.js';
import { items, presets, move, clamp, stageY } from './layout.js';

// Aiming at a cymbal stand or a guitar string should not require pixel accuracy.
// These volumes also let us batch the real models without using mesh names.
function targets() {
  return Object.entries(items).map(([id, [x,z,w,d,h]]) => {
    const y = id === 'lights' ? 2.02 : stageY(z);
    const bounds = new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,y+h,z+d/2));
    const anchor = new T.Vector3(x,y+h*.65,z);
    if (id === 'desk') anchor.set(4.83, 1.05, z);
    if (id === 'lights') anchor.set(1.73,2.96,-4.13);
    if (id === 'amp') anchor.x -= .26;
    if (id === 'box') anchor.y = .65;
    return { id, bounds, anchor };
  });
}

function release(scene, renderer) {
  const materials = new Set();
  scene.traverse(obj => {
    obj.geometry?.dispose();
    if (obj.material) materials.add(obj.material);
  });
  for (const mat of materials) {
    mat.map?.dispose();
    mat.dispose();
  }
  renderer.dispose();
}

export function createWalk({canvas, joystick, markers, focus, action, lost, onMove}) {
  const context=canvas.getContext('webgl2',{alpha:false, antialias:true, powerPreference:'high-performance'});
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context});
  const scene=new T.Scene();
  let room;
  try { room = buildRoom(scene); }
  catch (error) { release(scene,renderer); throw error; }
  const camera=new T.PerspectiveCamera(59,1,.035,32);
  const controls=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:controls.signal});
  const held=new Set();
  const player={ x:0, z:0, yaw:0, pitch:0, seated:false };
  let frame=0, previous=0, width=1, height=1, ratio=1, moving=false, paused=false, disposed=false;
  let drag=null, stick=null, stickX=0,stickZ=0, hover=null;
  let canvasTarget='';
  const all=targets();
  const raycaster=new T.Raycaster(), cursor=new T.Vector2(), projected=new T.Vector3(), hit=new T.Vector3();
  const markerNodes = new Map([...markers.children].map(el=>[el.dataset.id,el]));

  function aim(x,y){
    cursor.set(x/width*2-1,1-y/height*2);
    raycaster.setFromCamera(cursor,camera);
    let best='', distance=Infinity;
    for (const item of all) {
      if (item.bounds.containsPoint(camera.position)) continue;
      if (!raycaster.ray.intersectBox(item.bounds,hit)) continue;
      const depth=hit.distanceToSquared(camera.position);
      if (depth<distance) { best=item.id;distance=depth; }
    }
    return best;
  }
  function updateFocus(){
    const pointer=hover && aim(hover.x,hover.y);
    const id=pointer || canvasTarget;
    focus(id);
    canvas.style.cursor = drag?'grabbing':pointer?'pointer':'grab';
  }
  function draw(){
    camera.position.set(player.x,(player.seated?1.04:1.51)+stageY(player.z),player.z);
    camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
    renderer.render(scene,camera);
    canvasTarget=aim(width/2,height/2);
    let best=canvasTarget?0:.46;
    for (const item of all){
      projected.copy(item.anchor).project(camera);
      const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
      const node=markerNodes.get(item.id);
      const visible=projected.z<1 && projected.z>-1 && x>=15 && x<width-15 &&
        y>64 && y<height-75 && aim(x,y)===item.id;
      if(node) {
        node.hidden=!visible;
        if(visible) node.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
      }
      if (!visible) continue;
      const score=Math.hypot(projected.x,projected.y);
      if(score<best) {canvasTarget=item.id; best=score;}
    }
    updateFocus();
  }
  function request(){
    if (!disposed && !paused && !frame && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function setResolution(active){
    // Limit fill rate while moving. A stationary view is rendered once at
    // reading resolution, then the render loop goes to sleep.
    const scale=active?Math.min(ratio,1.12,Math.sqrt(980000/(width*height))):ratio;
    if (renderer.getPixelRatio()!==scale) renderer.setPixelRatio(scale);
    moving=active;
  }
  function resize(){
    width=canvas.clientWidth||1; height=canvas.clientHeight||1;
    camera.aspect=width/height;
    camera.fov=clamp(59+30*(1.15-camera.aspect),54,84);
    camera.updateProjectionMatrix();
    ratio=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2200000/(width*height)));
    setResolution(false);
    renderer.setSize(width,height,false);
    request();
  }
  function tick(now){
    frame=0;
    const dt=previous ? clamp((now-previous)/1000,.001,.075) : 1/60;
    previous=now;
    const key=code=>Number(held.has(code));
    const forward=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-stickZ;
    const side=key('KeyD')-key('KeyA')+stickX;
    const turn=key('ArrowLeft')-key('ArrowRight'), tilt=key('KeyR')-key('KeyF');
    const walking=!!(forward||side||turn||tilt);
    const active=walking||!!drag?.moved;
    if (walking) {
      player.yaw+=turn*dt*1.85;
      player.pitch=clamp(player.pitch+tilt*dt*1.22,-1.32,1.17);
      if (forward||side) {
        stand();
        const step=dt*2.56/Math.max(1,Math.hypot(forward,side));
        const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
        move(player,(cos*side-sin*forward)*step,(-cos*forward-sin*side)*step);
      }
      hover=null;
      onMove();
    }
    if(active!==moving) setResolution(active);
    const animating=room.animate(now);
    draw();
    if(walking||animating) request();
    else previous=0;
  }
  function stand(){
    if (!player.seated) return;
    player.seated=false;
    player.x=-4.12;
    player.z=1.09;
  }
  function sit(){
    if (player.seated) stand();
    else Object.assign(player,{seated:true,x:-4.89,z:1.07,yaw:-.86,pitch:-.05});
    hover=null;
    request();
    return player.seated;
  }
  function teleport(name){
    const [,x,z,yaw,pitch]=presets[name];
    Object.assign(player,{x,z,yaw,pitch,seated:false});
    resetInput();
    request();
  }
  const keys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','KeyF'];
  listen(window,'keydown',e=>{
    if(paused||e.ctrlKey||e.altKey||e.metaKey||e.isComposing) return;
    if (e.code==='KeyE' && !e.repeat) {
      e.preventDefault();
      action(player.seated?'couch':(hover && aim(hover.x,hover.y)) || canvasTarget);
    }
    if(!keys.includes(e.code))return;
    e.preventDefault();held.add(e.code);request();
  });
  listen(window,'keyup',e=>{ if (held.delete(e.code)) request(); });
  listen(canvas,'pointerdown',e=>{
    if(paused||drag||e.button!==0)return;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    hover=null;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:player.yaw,pitch:player.pitch,moved:false};
  });
  listen(canvas,'pointermove',e=>{
    if(paused)return;
    if(!drag){
      if(e.pointerType==='mouse') { hover={x:e.clientX,y:e.clientY}; updateFocus(); }
      return;
    }
    if(drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    const sensitivity=2.55/clamp(width,390,950);
    player.yaw=drag.yaw-dx*sensitivity;
    player.pitch=clamp(drag.pitch-dy*sensitivity*.78,-1.32,1.17);
    onMove();
    request();
  });
  listen(canvas,'pointerleave',()=>{hover=null;updateFocus();});
  function dragEnd(e){
    if(drag?.id!==e.pointerId)return;
    const tap=e.type==='pointerup'&&!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;
    drag=null;
    if(tap&&!paused){
      const id=aim(e.clientX,e.clientY);
      if(id)action(id);
    }
    request();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,dragEnd);
  function push(e){
    if(stick?.id!==e.pointerId)return;
    const dx=e.clientX-stick.x,dz=e.clientY-stick.y;
    const scale=Math.max(stick.radius,Math.hypot(dx,dz));
    stickX=dx/scale;stickZ=dz/scale;
    if(Math.hypot(stickX,stickZ)<.08)stickX=stickZ=0;
    joystick.style.setProperty('--dx',stickX*stick.radius+'px');
    joystick.style.setProperty('--dy',stickZ*stick.radius+'px');
    request();
  }
  function releaseStick(){
    stick=null;stickX=stickZ=0;
    joystick.style.removeProperty('--dx');joystick.style.removeProperty('--dy');
    request();
  }
  listen(joystick,'pointerdown',e=>{
    if(paused||stick||e.button!==0)return;
    const rect=joystick.getBoundingClientRect();
    stick={id:e.pointerId,x:rect.x+rect.width/2,y:rect.y+rect.height/2,radius:rect.width*.32};
    joystick.setPointerCapture(e.pointerId);push(e);
  });
  listen(joystick,'pointermove',push);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    listen(joystick,type,e=>{if(e.pointerId===stick?.id) releaseStick();});
  }
  function resetInput(){
    drag=hover=null; held.clear();releaseStick();previous=0;
  }
  function pause(value) {
    paused=value;
    cancelAnimationFrame(frame);frame=0;
    resetInput();
  }
  listen(window,'blur',resetInput);
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();pause(true);lost();});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    teleport, sit, player, pause,
    update(look,open,playing){room.update(look,open,playing); request();},
    dispose(){
      disposed=true;
      controls.abort();observer.disconnect();
      cancelAnimationFrame(frame);
      release(scene,renderer);
      renderer.forceContextLoss();
    }
  };
}
