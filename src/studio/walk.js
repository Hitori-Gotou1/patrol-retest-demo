import * as T from 'three';
import { motionPreference } from '../room/preferences.js';
import { move, clamp } from './layout.js';

// Aiming at a cymbal stand or a guitar string should not require pixel accuracy.
// These volumes also let us batch the real models without using mesh names.
function targets({ items, bottom, stageY, anchors, walls=[] }) {
  return [...Object.entries(items),...walls.map(size=>[null,size])].map(([id, [x,z,w,d,h]]) => {
    const y = bottom[id] ?? stageY(z);
    const bounds = new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,y+h,z+d/2));
    const anchor = new T.Vector3(x,y+h*.65,z);
    if (anchors[id]) anchor.fromArray(anchors[id]);
    return { id, bounds, anchor };
  });
}

function release(scene) {
  const materials = new Set();
  scene.traverse(obj => {
    if(obj.isReflector)obj.getRenderTarget().dispose();
    obj.geometry?.dispose();
    if (obj.material) materials.add(obj.material);
  });
  for (const mat of materials) {
    mat.map?.dispose();
    mat.dispose();
  }
}

export function createWalk({canvas, joystick, markers, focus, action, lost, onMove, meters}) {
  const context=canvas.getContext('webgl2',{alpha:false, antialias:true, powerPreference:'high-performance'});
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context});
  let room, scene, layout, all, markerNodes, composing=false;
  const motion=motionPreference();
  let reduced=motion.matches;
  function motionChanged(){ reduced=motion.matches; request(); }
  const camera=new T.PerspectiveCamera(59,1,.035,62);
  const controls=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:controls.signal});
  const held=new Set();
  const player={ x:0, z:0, yaw:0, pitch:0, seated:false };
  let frame=0, previous=0, width=1, height=1, ratio=1, moving=false, paused=true, disposed=false;
  let drag=null, stick=null, stickX=0,stickZ=0, hover=null;
  let canvasTarget='', tapped='', slot=-1;
  const raycaster=new T.Raycaster(), cursor=new T.Vector2(), projected=new T.Vector3(), hit=new T.Vector3();
  function enter(buildRoom, next, previousPose, look, open, playing, notes, raining) {
    // Keep the WebGL context and input bindings when moving between locations.
    const fresh=new T.Scene();
    let nextRoom;
    try { nextRoom=buildRoom(fresh); }
    catch (error) { release(fresh); throw error; }
    if (scene) release(scene);
    scene=fresh;
    room=nextRoom;
    layout=next;
    all=targets(layout);
    markerNodes=new Map([...markers.children].map(el=>[el.dataset.id,el]));
    setPose('start');
    if (previousPose) Object.assign(player, previousPose);
    resize();
    room.setNotes?.(notes);
    room.rain.set(raining);
    room.rain.advance(Infinity,reduced);
    room.update(look,open,playing);
    // Restore the exact pose and set before revealing the canvas. Don't
    // replay the slide or sunset when returning to an already open room.
    room.animate(Infinity);
    room.react?.(reduced?null:meters());
    draw();
    pause(false);
  }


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
    return layout.aliases?.[best]??best;
  }
  function updateFocus(){
    const pointer=hover && aim(hover.x,hover.y);
    const id=pointer || canvasTarget;
    focus(id);
    canvas.style.cursor = drag?'grabbing':pointer&&!composing?'pointer':'grab';
  }
  let previousView;
  function draw(){
    camera.position.set(player.x,(player.seated?(layout.seatHeight??1.04):1.51)+layout.stageY(player.z),player.z);
    camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
    renderer.render(scene,camera);
    // Project the markers only if the camera moved, not on every audio pulse.
    if(previousView && previousView.x===player.x && previousView.z===player.z &&
       previousView.yaw===player.yaw && previousView.pitch===player.pitch &&
       previousView.seated===player.seated) {
      updateFocus();
      return;
    }
    previousView={...player};
    canvasTarget=aim(width/2,height/2);
    let best=canvasTarget?0:.46;
    for (const item of all){
      if(!item.id||!markerNodes.has(item.id))continue;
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
  function lens(value){
    composing=value>0;
    camera.zoom=composing?value:1;
    camera.updateProjectionMatrix();
    previousView=null;
    resetInput();
    request();
  }
  function request(){
    if (room && !disposed && !paused && !frame && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function setResolution(active){
    // Limit fill rate while moving. A stationary view is rendered once at
    // reading resolution, then the render loop goes to sleep.
    const scale=active?Math.min(ratio,1.12,Math.sqrt(980000/(width*height))):ratio;
    if (renderer.getPixelRatio()!==scale) renderer.setPixelRatio(scale);
    moving=active;
  }
  function resize(){
    previousView=null;
    width=canvas.clientWidth||1; height=canvas.clientHeight||1;
    camera.aspect=width/height;
    // Give both outside instruments breathing room in portrait.
    const horizontal=2*Math.atan(.50/camera.aspect)*180/Math.PI;
    camera.fov=clamp(Math.max(59+30*(1.15-camera.aspect),horizontal),54,103);
    camera.updateProjectionMatrix();
    ratio=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2200000/(width*height)));
    setResolution(false);
    renderer.setSize(width,height,false);
    request();
  }
  // Never queue a string of stale lighting frames ahead of a user's tap.
  // Poll a GL fence without blocking the main thread. Input can request a
  // fresh frame immediately, independently of these light-only repaints.
  let beatTimer=0, fence=null;
  function cancelBeat(){
    clearTimeout(beatTimer);
    beatTimer=0;
    if(fence)context.deleteSync(fence);
    fence=null;
  }
  function checkBeat(){
    if(fence && context.clientWaitSync(fence,0,0)===context.TIMEOUT_EXPIRED){
      beatTimer=setTimeout(checkBeat,32);
      return;
    }
    cancelBeat();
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
        move(player,(cos*side-sin*forward)*step,(-cos*forward-sin*side)*step,layout);
      }
      hover=null;
      onMove();
    }
    if(active!==moving) setResolution(active);
    const audio=room.react && !reduced ? meters() : null;
    const wet=room.rain.advance(now,reduced);
    const animating=room.animate(reduced?Infinity:now);
    room.react?.(audio);
    draw();
    if(walking||animating||wet) request();
    else {
      previous=0;
      // Share a single nonblocking repaint budget. A window outside the
      // camera frustum, or a reduced-motion view, costs no idle frames.
      const rain=!reduced && room.rain.visible();
      const lit=audio && Math.cos(player.yaw)>-Math.sin(camera.fov*Math.PI/360);
      if (!beatTimer && (rain||lit||room.moving?.())){
        fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
        beatTimer=setTimeout(checkBeat,room.moving?.()?23:rain?34:48);
      }
    }
  }
  function stand(){
    if (!player.seated) return;
    [player.x,player.z]=player.seated==='nook'?layout.nookExit:layout.stand;
    player.seated=false;
  }
  function sit(where=true){
    if (player.seated) stand();
    else Object.assign(player,{seated:where,...(where==='nook'?layout.nook:layout.seat)});
    hover=null;
    request();
    return player.seated;
  }
  function setPose(name){
    const [,x,z,yaw,pitch]=layout.presets[name];
    Object.assign(player,{x,z,yaw,pitch,seated:false});
    resetInput();
    request();
  }
  const keys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','KeyF'];
  listen(window,'keydown',e=>{
    if(paused||e.ctrlKey||e.altKey||e.metaKey||e.isComposing) return;
    if(composing&&(!['ArrowLeft','ArrowRight','KeyR','KeyF'].includes(e.code)||e.target!==canvas))return;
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
    tapped='';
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
    const sensitivity=2.55/clamp(width,390,950)/camera.zoom;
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
    tapped=tap&&!paused&&!composing?aim(e.clientX,e.clientY):'';
    slot=tapped==='box'||tapped==='board'?room.slotAt(raycaster):-1;
    request();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,dragEnd);
  // Touch browsers dispatch a compatibility click after pointerup. Opening a
  // dialog on pointerup would let that click select the page under the finger.
  listen(canvas,'click',()=>{
    const id=tapped;
    tapped='';
    if (id&&!paused) action(id,slot);
  });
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
    drag=hover=null; tapped=''; held.clear();releaseStick();previous=0;
  }
  function pause(value) {
    paused=value;
    cancelBeat();
    cancelAnimationFrame(frame);frame=0;
    resetInput();
  }
  listen(window,'blur',resetInput);
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();pause(true);lost();});
  motion.addEventListener('change',motionChanged);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    enter, sit, player, pause, request, lens,
    restore(pose,look,open,playing,raining){
      Object.assign(player,pose);
      resetInput();
      room.rain.set(raining);
      room.rain.advance(Infinity,reduced);
      room.update(look,open,playing);
      room.animate(Infinity);
      draw();
    },
    depart(){const ok=room.depart?.(reduced);if(ok)request();return ok;},
    drink(index){room.drink?.(index);request();},
    weather(on){room.rain.set(on);request();},
    teleport(name) {
      setPose(name);
      // Project targets before the guide closes, even when rendering is paused.
      draw();
    },
    photo(){
      // Read back only on demand, before the browser clears the GL drawing buffer.
      setResolution(false);
      draw();
      return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    },
    showPhotos(photos){room.showPhotos?.(photos,request);},
    labelTapes(){room.labelTapes?.();request();},
    setNotes(notes){room.setNotes?.(notes);request();},
    update(look,open,playing){room.update(look,open,playing); request();},
    dispose(){
      disposed=true;
      controls.abort();observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change',motionChanged);
      cancelBeat();
      if(scene) release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
