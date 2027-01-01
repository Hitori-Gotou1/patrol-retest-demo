import * as T from 'three';
import { createLookInput } from './lookInput.js';
import { motionPreference } from '../room/preferences.js';
import { windowPoint, windowRoute } from './bay.js';
import { startRide } from './parkState.js';
import { feedPoint } from './shoal.js';
import { move, clamp } from './layout.js';

// Aiming at a cymbal stand or a guitar string should not require pixel accuracy.
// These volumes also let us batch the real models without using mesh names.
export function createTargets({ items, bottom, stageY, anchors, walls=[], aliases }) {
  const all=[...Object.entries(items),...walls.map(size=>[null,size])].map(([id, [x,z,w,d,h]]) => {
    const y = bottom[id] ?? stageY(z);
    const bounds = new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,y+h,z+d/2));
    const anchor = new T.Vector3(x,y+h*.65,z);
    if (anchors[id]) anchor.fromArray(anchors[id]);
    return { id, bounds, anchor };
  });
  const hit=new T.Vector3();
  function pick(raycaster){
    let best='', distance=Infinity;
    for(const item of all){
      if(item.bounds.containsPoint(raycaster.ray.origin))continue;
      if(!raycaster.ray.intersectBox(item.bounds,hit))continue;
      const depth=hit.distanceToSquared(raycaster.ray.origin);
      if(depth<distance){best=item.id;distance=depth;}
    }
    return aliases?.[best]??best;
  }
  return {all,pick};
}

function printDimensions(width,height){
  const scale=Math.min(1920/Math.max(width,height),Math.sqrt(2200000/(width*height)));
  return [Math.round(width*scale),Math.round(height*scale)];
}

function release(scene) {
  const materials = new Set();
  scene.traverse(obj => {
    if(obj.isReflector)obj.getRenderTarget().dispose();
    if(obj.isInstancedMesh)obj.dispose();
    obj.geometry?.dispose();
    if (obj.material) materials.add(obj.material);
  });
  for (const mat of materials) {
    mat.map?.dispose();
    mat.dispose();
  }
}

export function createWalk({canvas, joystick, markers, focus, hover, onZoom, onSighting, onTrain, onCoast, onBoat, onPark, action, lost, onMove, onPosition, meters, inputChanged, sensitivity}) {
  const context=canvas.getContext('webgl2',{alpha:false, antialias:true, powerPreference:'high-performance'});
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context});
  let ride=null,closeup=null,following=false;
  let room, scene, layout, all, pick, markerNodes, composing=false;
  const motion=motionPreference();
  let reduced=motion.matches;
  function motionChanged(){ reduced=motion.matches; request(); }
  const camera=new T.PerspectiveCamera(59,1,.035,62);
  const controls=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:controls.signal});
  const held=new Set();
  const player={ x:0, z:0, yaw:0, pitch:0, seated:false };
  let frame=0, previous=0, width=1, height=1, ratio=1, moving=false, paused=true, disposed=false;
  let printSize=null, pointer=null, pinch=null;
  let drag=null, stick=null, stickX=0,stickZ=0;
  let canvasTarget='', tapped='', slot=-1;
  const raycaster=new T.Raycaster(), cursor=new T.Vector2(), projected=new T.Vector3();
  // Drop to the movement resolution during a sweep, then draw one sharp
  // stationary frame. No inertia, perpetual animation or delayed aiming.
  let previousView, turnTimer=0, slide=null, gaze=null, beforeSeat=null;
  function finishTurn(){
    clearTimeout(turnTimer);
    turnTimer=0;
    request();
  }
  function markTurning(){
    clearTimeout(turnTimer);
    turnTimer=setTimeout(finishTurn,110);
  }
  const input=createLookInput({canvas,listen,changed(mode,locked){
    previousView=null;
    clearHover();
    inputChanged(mode,locked);
    request();
  },turn(dx,dy){
    if(!(dx||dy)||drag)return;
    cancelApproach();
    gaze=null;
    slide=null;
    const gain=.0026*sensitivity()/100/camera.zoom;
    markTurning();
    if(ride){ride.pan(dx*gain,-dy*gain*.82);request();return;}
    player.yaw-=dx*gain;
    player.pitch=clamp(player.pitch-dy*gain*.82,-1.32,1.17);
    manualMove();
    request();
  }});
  // A quick tap can begin and end before the next animation frame.
  // Cancel on input, even if no held key or drag survives until tick().
  function cancelApproach(){
    if(!gaze?.destination&&!room?.flight?.destination)return;
    room?.flight?.cancel();
    gaze=null;
    onPosition?.(player);
  }
  function manualMove(){
    following=false;
    onMove();
  }
  function enter(buildRoom, next, previousPose, look, open, playing, notes, raining, initialPoint='start', projector=0,bay=null,journey=0,boat=null) {
    // Keep the WebGL context and input bindings when moving between locations.
    const fresh=new T.Scene();
    let nextRoom;
    try { nextRoom=buildRoom(fresh,onTrain,onCoast,onBoat); }
    catch (error) { release(fresh); throw error; }
    if(scene){
      leaveCloseup();
      leavePark();
      room.dispose?.(release);
      release(scene);
    }
    scene=fresh;
    room=nextRoom;
    layout=next;
    ({all,pick}=createTargets(layout));
    markerNodes=new Map([...markers.children].map(el=>[el.dataset.id,el]));
    for(const key of ['alt','beat','rings','front'])delete player[key];
    setPose(initialPoint);
    if (previousPose) Object.assign(player, previousPose);
    if(journey)room.journey?.seek(journey);
    room.pilot?.settle(boat);
    resize();
    room.setNotes?.(notes);
    room.rain.set(raining);
    room.rain.advance(Infinity,reduced);
    room.update(look,open,playing,player.seated,projector,bay);
    // Restore the exact pose and set before revealing the canvas. Don't
    // replay the slide or sunset when returning to an already open room.
    room.animate(Infinity);
    room.react?.(reduced?null:meters());
    draw();
    pause(false);
  }


  function aim(x,y){
    if(player.upper||room.journey&&player.seated)return '';
    cursor.set(x/width*2-1,1-y/height*2);
    raycaster.setFromCamera(cursor,camera);
    if(room.flight)return room.flight.pick(raycaster.ray,player);
    const target=pick(raycaster);
    if(target==='dial'&&room.theatre)return room.theatre.target(raycaster.ray);
    if(target===''&&room.pickWhale?.(raycaster.ray))return 'whale';
    if(room.canPick&&!room.canPick(target))return '';
    return target===''&&room.pickBoat?.(raycaster.ray)?'ferry':target;
  }
  function slotFor(id){
    if(id==='window')return windowPoint(raycaster.ray);
    if(id==='fish')return feedPoint(raycaster.ray);
    return id==='box'||id==='board'?room.slotAt(raycaster):-1;
  }
  function clearHover(){
    pointer=null;
    hover('',-1);
  }
  function highlight(){
    // Hover uses the same occlusion and cassette/photo selection as a click.
    // It never replaces the centre target used for the F key.
    const id=aim(pointer.x,pointer.y);
    hover(id,slotFor(id),pointer.x,pointer.y);
  }
  function positionCamera(){
    if(room.flight)return room.flight.pose(camera,player);
    const seatHeight=layout.seats&&player.z===layout.seat.z ? 1.3 : layout.seatHeight??1.04;
    camera.position.set(player.x,(player.seated?seatHeight:1.51)+(player.upper?layout.gallery.height:layout.stageY(player.z)),player.z);
    camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
  }
  function openCloseup(subject){
    resetInput();
    input.pause(true);
    cancelBeat();
    slide=gaze=null;
    try{closeup=subject.open(request,reduced,renderer);}
    finally{setResolution(false);}
    request();
    return closeup;
  }
  function leaveCloseup(){
    if(!closeup)return;
    closeup.close();
    closeup=null;
    input.pause(paused);
    previousView=null;
    resetInput();
  }
  function printCloseup(w,h){
    renderer.setDrawingBufferSize(w,h,1);
    try{return closeup.print(renderer);}
    finally{
      setResolution(false);
      closeup.draw(renderer,width,height);
    }
  }
  function leavePark(){
    if(!ride)return;
    room.parkLens().close();
    room.crane.decorate();
    room.bench.decorate();
    ride=null;
    onPark(null);
    resetInput();
    previousView=null;
    request();
  }
  function openPark(state,recalled=false){
    gaze=slide=null;
    resetInput();
    cancelBeat();
    room.animate(Infinity);
    room.parkLens().open(state.notes);
    ride=startRide(state,recalled,reduced,onPark);
    request();
  }
  function parkCommand(key){
    ride?.command(key);
    request();
  }
  function draw(now){
    if(ride){
      room.parkLens().render(renderer,width/height,ride.state,ride.rise,ride.night);
      return;
    }
    if(following)room.watchBoat(player);
    positionCamera();
    // Only the camera slides between neighbouring stools. The player already
    // owns the destination pose, so saves and input can finish immediately.
    if(slide){
      const t=reduced||!Number.isFinite(now)?1:T.MathUtils.smootherstep(now-slide.start,0,slide.duration);
      if(t===1)slide=null;
      else camera.position.x+=slide.dx*(1-t);
      previousView=null;
    }
    renderer.render(scene,camera);
    if(composing&&room.sighting)onSighting?.(room.sighting(camera)?.id??'');
    if(!composing)projectTargets();
  }
  function projectTargets(){
    // Project the markers only if the camera moved, not on every audio pulse.
    if(!room.flight&&previousView && previousView.revealed===room.theatre?.revealed &&
       previousView.whaleReady===room.whaleReady && previousView.x===player.x && previousView.z===player.z &&
       previousView.yaw===player.yaw && previousView.pitch===player.pitch &&
       previousView.docked===room.docked&&previousView.upper===player.upper&&previousView.seated===player.seated) {
      return;
    }
    previousView={...player,docked:room.docked,whaleReady:room.whaleReady,revealed:room.theatre?.revealed};
    onPosition?.(player,room.flight?.destination||gaze?.destination);
    canvasTarget=player.upper?'down':aim(width/2,height/2);
    // On desktop, only assist just outside a small target, in CSS pixels.
    // A ray stopped by a wall (null) must not search behind it.
    let best=canvasTarget===''?(input.desktop?22:.46):0;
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
      const score=input.desktop?Math.hypot(x-width/2,y-height/2):Math.hypot(projected.x,projected.y);
      if(score<best) {canvasTarget=item.id; best=score;}
    }
    focus(canvasTarget);
    if(pointer)highlight();
  }
  function lens(value,size){
    cancelApproach();
    gaze=null;
    slide=null;
    composing=value>0;
    if(composing)following=false;
    room.theatre?.expose(composing);
    if(composing&&(room.flight||room.theatre))room.animate(Infinity);
    room.rain.freeze?.(composing);
    if(!composing){room.crane?.decorate();room.bench?.decorate();}
    camera.zoom=composing?value:1;
    printSize=size;
    resetInput();
    resize();
  }
  function request(){
    if (room && !disposed && !paused && !frame && !document.hidden) frame=requestAnimationFrame(tick);
  }
  const bufferSize=new T.Vector2();
  function setResolution(active){
    // Limit fill rate while moving. A stationary view is rendered once at
    // reading resolution, then the render loop goes to sleep.
    const scale=active?Math.min(ratio,1.12,Math.sqrt(980000/(width*height))):ratio;
    renderer.getSize(bufferSize);
    if (renderer.getPixelRatio()!==scale || bufferSize.x!==width || bufferSize.y!==height) {
      renderer.setDrawingBufferSize(width,height,scale);
    }
    moving=active;
  }
  function resize(){
    previousView=null;
    width=canvas.clientWidth||1; height=canvas.clientHeight||1;
    camera.far=layout?.far??62;
    camera.aspect=printSize?printSize[0]/printSize[1]:width/height;
    // Give both outside instruments breathing room in portrait.
    const horizontal=2*Math.atan((layout?.minHalfWidth??.50)/camera.aspect)*180/Math.PI;
    camera.fov=clamp(Math.max(59+30*(1.15-camera.aspect),horizontal),54,103);
    camera.updateProjectionMatrix();
    ratio=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2200000/(width*height)));
    setResolution(false);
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
    if(closeup){
      const active=closeup.tick(now,reduced);
      if(active!==moving)setResolution(active);
      closeup.draw(renderer,width,height);
      if(active)request();
      return;
    }
    const key=code=>Number(held.has(code));
    const forward=key('KeyW')-key('KeyS')-stickZ;
    const side=key('KeyD')-key('KeyA')+stickX;
    const turn=key('ArrowLeft')-key('ArrowRight'), tilt=key('ArrowUp')-key('ArrowDown');
    const walking=!!(forward||side||turn||tilt);
    if(ride){
      if(walking)ride.pan((side-turn)*dt*1.38,(tilt+forward)*dt*.85);
      const animating=ride.advance(now,reduced);
      if(ride.closed){leavePark();return;}
      const active=!!(animating||walking||drag?.moved||turnTimer);
      if(active!==moving)setResolution(active);
      draw(now);
      if(animating||walking)request();
      return;
    }
    if(walking||drag?.moved){slide=null;gaze=null;room.flight?.cancel();}
    const gliding=room.flight?.advance(player,now,reduced);
    if(gaze){
      const t=reduced?1:T.MathUtils.smootherstep(now-gaze.start,0,gaze.route?.duration??785);
      player.yaw=gaze.yaw+gaze.turn*t;
      player.pitch=T.MathUtils.lerp(gaze.pitch,gaze.end,t);
      if(gaze.route)Object.assign(player,gaze.route.point(gaze.returning?1-t:t));
      if(t===1)gaze=null;
    }
    const sliding=!!slide;
    const active=!!gliding||walking||!!drag?.moved||!!turnTimer||sliding||!!gaze||!!room.journey?.running||!!room.pilot?.running;
    if (walking) {
      player.yaw+=turn*dt*1.85;
      player.pitch=clamp(player.pitch+tilt*dt*1.22,-1.32,1.17);
      if (forward||side) {
        stand();
        const fast=key('ShiftLeft')||key('ShiftRight');
        const step=dt*(fast?4.15:2.56)/Math.max(1,Math.hypot(forward,side));
        const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
        if(room.flight)room.flight.steer(player,side,forward,dt*(fast?39:22));
        else move(player,(cos*side-sin*forward)*step,(-cos*forward-sin*side)*step,player.upper?layout.gallery:(room.footing??layout));
      }
      manualMove();
    }
    const wet=room.rain.advance(now,reduced);
    const animating=room.animate(reduced?Infinity:now);
    // Reuse the movement resolution while the clock opens. Once it shuts
    // the track mix may keep playing, but it no longer needs video frames.
    const sweeping=active||!!(room.theatre&&animating);
    if(sweeping!==moving)setResolution(sweeping);
    const live=!room.theatre||(room.theatre.revealed&&!composing);
    const audio=room.react && !reduced && live ? meters() : null;
    room.react?.(audio);
    draw(now);
    if(walking||animating||wet||sliding||gaze||gliding) request();
    else {
      previous=0;
      // Share a single nonblocking repaint budget. A window outside the
      // camera frustum, or a reduced-motion view, costs no idle frames.
      const rain=!reduced && room.rain.visible(camera);
      const lit=audio && Math.cos(player.yaw)>-Math.sin(camera.fov*Math.PI/360);
      if (!beatTimer && (rain||lit||room.moving?.())){
        fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
        beatTimer=setTimeout(checkBeat,room.moving?.()?23:rain?34:48);
      }
    }
  }
  function stand(returnToSpot=false){
    if(!player.seated)return;
    gaze=null;
    slide=null;
    if(returnToSpot&&player.seated==='nook'){
      // Pressing F returns to the same side of the doors, already facing
      // the handle. Walking out still takes a normal step from the sill.
      const [,x,z,yaw,pitch]=layout.presets.closet;
      Object.assign(player,beforeSeat??{x,z,yaw,pitch});
    }else{
      if(layout.seats)player.z=layout.stand[1];
      else [player.x,player.z]=player.seated==='nook'?layout.nookExit:layout.stand;
      if(layout.skyView&&player.pitch>.8)player.pitch=0;
    }
    beforeSeat=null;
    player.seated=false;
    room.seatChanged?.(false);
  }
  function takeSeat(where,up=false){
    if(!player.seated&&where==='nook')beforeSeat={...player};
    gaze=null;
    Object.assign(player,{seated:where,...(where==='nook'?layout.nook:layout.seat)});
    if(up)Object.assign(player,layout.skyView);
    room.seatChanged?.(where);
    request();
    return where;
  }
  function sit(where=true){
    if(!player.seated)return takeSeat(where);
    stand(true);
    request();
    return false;
  }
  function lookUp(up){
    turnTo(up?layout.skyView:layout.seat);
  }
  function byWindow(saved){
    const [,x,z,yaw,pitch]=layout.presets.window;
    const target=saved||{x,z,yaw,pitch};
    const canRetrace=!saved||Math.hypot(player.x-x,player.z-z)<.001;
    const route=!reduced&&canRetrace&&windowRoute(saved||player,layout);
    // Use the guide's instant arrival when furniture blocks the curve.
    if(!route){
      gaze=null;
      Object.assign(player,target);
      resetInput();
      request();
      return;
    }
    turnTo(target);
    Object.assign(gaze,{route,returning:!!saved});
  }
  function turnTo({yaw,pitch}){
    const diff=yaw-player.yaw;
    if(reduced)Object.assign(player,{yaw,pitch});
    else gaze={start:performance.now(),yaw:player.yaw,pitch:player.pitch,
      turn:Math.atan2(Math.sin(diff),Math.cos(diff)),end:pitch};
    request();
  }
  function setPose(name){
    gaze=null;beforeSeat=null;
    room.seatChanged?.(false);
    delete player.upper;
    following=!!layout.gallery&&name==='deck';
    if(following)player.upper=true;
    const [,x,z,yaw,pitch]=layout.presets[name];
    Object.assign(player,{x,z,yaw,pitch,seated:false});
    layout.arrive?.(name,player);
    layout.frameView?.(name,player,width/height);
    // In portrait the lanterns sit closer than the glass. Back up enough
    // to keep both inside the frame when arriving via the map.
    if(name==='fish'&&width<height)player.x-=.47;
    // Fit both panels of the painted doors in a phone's narrower field of view.
    if(name==='closet'&&width<height)player.x-=.285;
    resetInput();
    request();
  }
  const steps=['KeyW','KeyS','KeyA','KeyD'];
  const arrows=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  listen(window,'keydown',e=>{
    if(closeup||paused||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.isContentEditable||
       e.target.matches?.('input,textarea,select'))return;
    if(e.code==='Tab'){input.cursor();return;}
    if(composing&&(!arrows.includes(e.code)||e.target!==canvas))return;
    if(ride&&e.code==='KeyF')return;
    if(e.code==='KeyF'){
      e.preventDefault();
      if(e.repeat)return;
      if(player.seated){action('stand');return;}
      // A key can land between the last pointer event and the next frame.
      // Resolve both the visible command and the exact cassette/photo slot
      // with the current camera, never the last projected marker's ray.
      positionCamera();
      camera.updateMatrixWorld();
      projectTargets();
      const id=canvasTarget;
      if(!id)return;
      const detail=(id==='box'||id==='board'||id==='fish'||id==='window')&&aim(width/2,height/2)===id;
      action(id,detail?slotFor(id):undefined);
      return;
    }
    if(e.code==='ShiftLeft'||e.code==='ShiftRight'){held.add(e.code);return;}
    if(!steps.includes(e.code)&&!arrows.includes(e.code))return;
    e.preventDefault();
    if(e.repeat)return;
    cancelApproach();
    if(steps.includes(e.code))input.capture();
    held.add(e.code);
    request();
  });
  listen(window,'keyup',e=>{ if (held.delete(e.code)) request(); });
  function separation(){
    return Math.hypot(drag.lastX-pinch.lastX,drag.lastY-pinch.lastY);
  }
  function beginDrag(point,moved=false){
    drag={...point,x:point.lastX,y:point.lastY,yaw:player.yaw,pitch:player.pitch,moved};
  }
  listen(canvas,'pointerdown',e=>{
    if(closeup||paused||e.button!==0)return;
    const point={id:e.pointerId,lastX:e.clientX,lastY:e.clientY,mouse:e.pointerType==='mouse'};
    if(drag){
      if((!composing&&!ride)||pinch||drag.mouse||point.mouse||drag.id===point.id)return;
      canvas.setPointerCapture(e.pointerId);
      pinch=point;
      pinch.zoom=ride?.state.zoom??camera.zoom;
      pinch.start=Math.max(12,separation());
      drag.moved=true;
      return;
    }
    tapped='';
    canvas.focus({preventScroll:true});
    if(point.mouse&&(!input.pointing||composing))return;
    if(!point.mouse)input.touch();
    canvas.setPointerCapture(e.pointerId);
    beginDrag(point);
  });
  listen(canvas,'pointerleave',clearHover);
  listen(canvas,'pointermove',e=>{
    if(paused)return;
    if(e.pointerType==='mouse'&&input.pointing&&!composing&&!ride){
      pointer={x:e.clientX,y:e.clientY};
      highlight();
    }
    if(!drag)return;
    const point=drag.id===e.pointerId?drag:pinch?.id===e.pointerId?pinch:null;
    if(!point)return;
    point.lastX=e.clientX;
    point.lastY=e.clientY;
    if(pinch){
      const zoom=Math.round(clamp(pinch.zoom*separation()/pinch.start,1,2.5)*10)/10;
      if(ride){ride.zoom(zoom);request();return;}
      if(zoom!==camera.zoom){
        camera.zoom=zoom;
        camera.updateProjectionMatrix();
        onZoom(zoom);
        request();
      }
      return;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    // In cursor mode a drag cancels the click without turning the camera.
    if(drag.mouse){drag=null;return;}
    drag.moved=true;
    const sensitivity=2.55/clamp(width,390,950)/camera.zoom;
    if(ride){
      ride.pan((dx-(drag.lastDX||0))*sensitivity,((drag.lastDY||0)-dy)*sensitivity*.78);
      drag.lastDX=dx;drag.lastDY=dy;
      request();
      return;
    }
    cancelApproach();
    player.yaw=drag.yaw-dx*sensitivity;
    player.pitch=clamp(drag.pitch-dy*sensitivity*.78,-1.32,1.17);
    manualMove();
    request();
  });
  function dragEnd(e){
    if(pinch&&(drag.id===e.pointerId||pinch.id===e.pointerId)){
      // Rebase either remaining finger so the view doesn't jump after a pinch.
      beginDrag(drag.id===e.pointerId?pinch:drag,true);
      pinch=null;
      return;
    }
    if(drag?.id!==e.pointerId)return;
    const tap=e.type==='pointerup'&&!drag.moved&&(!drag.mouse||input.pointing)&&
      Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;
    drag=null;
    if(ride){
      if(tap&&!paused&&ride.state.view==='full'){
        const key=room.parkLens().pick(raycaster,e.clientX/width*2-1,1-e.clientY/height*2);
        if(key!==null)parkCommand(key);
      }
      request();
      return;
    }
    tapped=tap&&!paused&&!composing?aim(e.clientX,e.clientY):'';
    slot=slotFor(tapped);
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
    else cancelApproach();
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
    if(room?.flight?.destination)cancelApproach();
    input.reset();
    finishTurn();
    clearHover();
    drag=pinch=null; tapped=''; held.clear();releaseStick();previous=0;
  }
  function pause(value) {
    if(value){cancelApproach();slide=null;gaze=null;}
    if(!value){ride?.resume();closeup?.resume();}
    paused=value;
    input.pause(value||!!closeup);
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
    enter, sit, takeSeat, lookUp, player, pause, request, lens, input,
    openCatcher:()=>openCloseup(room.crane),printCatcher:()=>printCloseup(1200,1200),
    openBench:()=>openCloseup(room.bench),printBench:()=>printCloseup(1244,1418),
    leaveCloseup,
    flyTo(id){
      if(room.flight.destination)room.flight.cancel();
      else room.flight.go(player,id,reduced);
      onPosition?.(player,room.flight.destination);
      request();
    },
    switchView(){
      player.front=!player.front;
      onPosition?.(player,room.flight.destination);
      request();
    },
    chime(){
      const item=room.flight.strike(player,performance.now(),reduced);
      onPosition?.(player,room.flight.destination);
      request();
      return item;
    },
    ringBell(){room.ringBell(reduced);request();},
    sighting(){
      positionCamera();
      camera.updateMatrixWorld();
      return room.sighting?.(camera);
    },
    get theatre(){return room.theatre;},
    get journey(){return room.journey;},
    get pilot(){return room.pilot;},
    get guitar(){return room.bench?.current;},
    get plush(){return room.crane?.placed;},
    openPark,leavePark,parkCommand,
    freezePark(){return ride?.freeze();},
    zoomPark(amount){if(ride){markTurning();ride.zoom(ride.state.zoom+amount);request();}},
    byWindow,
    expose(value){
      room.bay.frame(value);
      // A print must include the same night lighting even during the fade.
      if(value!==null)room.animate(Infinity);
      request();
    },
    restore(pose,look,open,playing,raining,projector=0,bay=null,plush=-1,guitar=0,journey=0,boat=null){
      following=false;delete player.upper;
      room.pilot?.settle(boat);
      room.journey?.seek(journey);
      room.bench?.decorate(guitar);
      room.crane?.decorate(plush);
      gaze=null;beforeSeat=null;
      Object.assign(player,pose);
      resetInput();
      room.rain.set(raining);
      room.rain.advance(Infinity,reduced);
      room.update(look,open,playing,player.seated,projector,bay);
      room.animate(Infinity);
      if(room.theatre)room.react(null);
      draw();
    },
    feedFish(point){
      if(point===undefined){
        // The on-screen action follows the centre, never a stale hover ray.
        point=aim(width/2,height/2)==='fish'?slotFor('fish'):0;
      }
      const result=room.aquarium.feed(point,reduced);
      request();
      return result;
    },
    fishLight(){
      const sunset=room.aquarium.lamp(reduced);
      request();
      return sunset;
    },
    holdMeteor(value){room.holdMeteor?.(value);request();},
    freezeFish(value){return room.aquarium?.freeze(value);},
    restoreFish(value){room.aquarium?.restore(value);},
    seekTrain(value){room.seekTrain?.(value);request();},
    depart(){const ok=room.depart?.(reduced);if(ok)request();return ok;},
    record(index,clock=null){room.record?.(index,clock);request();},
    meal(index,seat,drink,sitDown=false){
      if(sitDown){
        const target=layout.seats[seat];
        const dx=player.x-target.x;
        const facing=Math.cos(player.yaw-target.yaw)>.96&&Math.abs(player.pitch-target.pitch)<.25;
        slide=player.seated&&!reduced&&dx&&facing
          ? {dx,start:performance.now(),duration:Math.abs(dx)>1?680:460} : null;
        Object.assign(player,target,{seated:true});
        resetInput();
      }
      room.meal(index,seat,drink,sitDown&&!reduced);
      request();
    },
    weather(on){room.rain.set(on);request();},
    teleport(name) {
      cancelApproach();
      const route=!paused&&!reduced&&layout.approach?.(name,player);
      if(route){
        resetInput();
        turnTo(route);
        // A second press reverses the current journey from this pose.
        gaze.route=route;
        gaze.destination=name;
        onPosition?.(player,name);
        return;
      }
      setPose(name);
      // Re-sample street motion after a view that was asleep or behind the map.
      room.animate(reduced?Infinity:performance.now());
      draw();
    },
    photo(){
      // Read back only on demand, before the browser clears the GL drawing buffer.
      const capture=ride?printDimensions(width,height):printSize;
      if(capture)renderer.setDrawingBufferSize(...capture,1);
      else setResolution(false);
      try {
        // Hold a reproducible exposure if the shutter is pressed during dusk.
        if(room.journey||room.pilot)room.rain.advance(Infinity,true);
        room.animate(reduced||room.journey||room.pilot||room.flight||room.theatre?Infinity:performance.now());
        if(room.theatre)room.react(null);
        draw();
        return new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      } finally {
        // toBlob takes its snapshot synchronously. Restore the preview buffer
        // before the next paint, even if the browser denies readback.
        if(capture){
          setResolution(false);
          draw();
        }
      }
    },
    showPhotos(photos){room.showPhotos?.(photos,request);},
    labelTapes(){room.labelTapes?.();request();},
    setNotes(notes){room.setNotes?.(notes);request();},
    update(look,open,playing,projector=0,bay=null){room.update(look,open,playing,player.seated,projector,bay); previousView=null; request();},
    dispose(){
      disposed=true;
      input.pause(true);
      clearTimeout(turnTimer);
      controls.abort();observer.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener('change',motionChanged);
      cancelBeat();
      room?.dispose?.(release);
      if(scene) release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
