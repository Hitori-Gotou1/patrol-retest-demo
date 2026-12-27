import * as T from 'three';
import { print } from './prints.js';
import { slideArt, stars, moonDial, meteor, floorStars } from './skyPrints.js';
import { home } from './homeLayout.js';

// Brass orrery on the bookcase. Its light and the two painted slides use
// one fade, including when a second press interrupts the first transition.
function orrery(kit){
  const {box,panel,mesh,rod,fixed,turn,glow}=kit;
  const [x,z]=home.items.projector;
  const brass='#da934d',edge='#f6c778',wood='#643743',ink='#212341';
  const y=1.729;
  rod(x,y+.027,z,.216,.052,wood);
  rod(x,y+.061,z,.197,.029,brass);
  rod(x,y+.103,z,.174,.069,ink);
  rod(x,y+.144,z,.183,.024,edge);
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16;
    box(x+.175*Math.cos(a),y+.104,z+.175*Math.sin(a),.01,.05,.01,brass);
  }
  const crown=kit.lit('#ffe285');
  rod(x+.19,y+.104,z,.04,.041,crown).rotation.z=turn;
  const globe=mesh(fixed,new T.SphereGeometry(.168,40,28),
    new T.MeshLambertMaterial({map:print(768,384,(c,w,h)=>stars(c,w,h))}),x,y+.313,z);
  globe.rotation.z=-.32;
  for(let i=0;i<3;i++){
    const hoop=mesh(fixed,new T.TorusGeometry(.213,.007,8,68),i?brass:edge,x,y+.312,z);
    hoop.rotation.set([.06,.833,1.122][i],[turn,0,.11][i],0,'YXZ');
  }
  for(let i=0;i<38;i++){
    const a=i*2.39996,dy=(i+.5)/19-1,r=.17*Math.sqrt(1-dy*dy);
    mesh(fixed,new T.SphereGeometry(i%6?.005:.01,8,6),crown,
      x+r*Math.sin(a),y+.313+.17*dy,z+r*Math.cos(a));
  }
  mesh(fixed,new T.SphereGeometry(.028,12,8),edge,x,y+.531,z);
  const badge=new T.MeshBasicMaterial({map:print(468,154,(c,w,h)=>{
    c.fillStyle='#331f43';c.fillRect(0,0,w,h);
    c.strokeStyle='#fbbe65';c.lineWidth=5;c.strokeRect(9,8,w-18,h-16);
    c.textAlign='center';c.fillStyle='#ffebb7';c.font='bold 62px serif';c.fillText('星 空 灯',234,81);
    c.font='bold 26px monospace';c.fillText('01  WHALE   /   02  RAIL',234,125);
  })});
  box(-2.34,1.628,z,.038,.142,.393,wood);
  panel(-2.316,1.628,z,.38,.125,badge,turn);
  const haze=glow('#ffa973',.36);
  panel(-2.381,y+.316,z,.95,.97,haze,turn);
  return {haze,crown};
}

export function buildStarLamp(kit,scene){
  const {haze,crown}=orrery(kit);
  const honey=new T.Color('#ffe285'),ice=new T.Color('#9efcff'),peach=new T.Color('#ff9c7c');
  const spill=new T.PointLight('#fc937e',0,1.986,1.6);
  spill.position.set(-2.24,2.02,2);
  scene.add(spill);

  // The ink is projected in room coordinates. Leave the window, door,
  // bed frame, posters' foreground objects and light shade in the depth test.
  let sky,dial,reflections,comet;
  const wall=new T.Group(),ceiling=new T.Group();
  wall.position.set(-2.826,1.89,-1.035);
  wall.rotation.y=kit.turn;
  wall.scale.setScalar(3.61);
  ceiling.position.set(-.913,3.066,home.seat.z);
  ceiling.rotation.set(kit.turn,-kit.turn,0,'YXZ');
  ceiling.scale.setScalar(2.206);
  scene.add(wall,ceiling);
  const pictures=[];
  function prepare(mode){
    if(!sky){
      dial=new T.MeshBasicMaterial({map:print(512,512,moonDial),transparent:true,depthWrite:false});
      kit.mesh(scene,new T.CircleGeometry(.386,56),dial,0,2.631,-.18).rotation.x=kit.turn;
      reflections=new T.MeshBasicMaterial({map:print(880,844,floorStars),transparent:true,
        depthWrite:false,blending:T.AdditiveBlending});
      kit.panel(0,.021,0,5.64,5.44,reflections,0,kit.up,scene);
      const flash=new T.MeshBasicMaterial({map:print(384,84,meteor),transparent:true,
        depthWrite:false,blending:T.AdditiveBlending});
      comet=kit.panel(0,0,.001,.262,.057,flash,0,0,wall);
      comet.renderOrder=1;
      sky=new T.MeshBasicMaterial({map:print(1024,1024,stars),depthWrite:false,transparent:true});
      for(const [x,y,z,w,h,ry,rx] of [
        [0,3.073,0,5.795,5.593,-kit.turn,kit.turn],
        [-2.833,1.55,0,5.59,3.06,kit.turn,0],
        [0,1.55,2.794,5.79,3.06,Math.PI,0],
        [2.895,1.55,0,5.59,3.06,-kit.turn,0],
        [0,1.55,-2.794,5.79,3.06,0,0],
      ])kit.panel(x,y,z,w,h,sky,ry,rx,scene).renderOrder=-4;
    }
    if(pictures[mode])return;
    const art=new T.MeshBasicMaterial({
      map:print(1600,960,(c,w,h)=>slideArt(c,w,h,mode===2)),depthWrite:false,transparent:true,opacity:0
    });
    pictures[mode]=art;
    for(const surface of [wall,ceiling]){
      kit.panel(0,0,0,1,.6,art,0,0,surface).renderOrder=mode-3;
    }
  }
  let mode=0,started=-Infinity,from=[0,0],whale=0,rail=0;
  let overhead=false,held=false;
  function select(next,bed){
    if(next===mode&&(!next||bed===overhead))return;
    overhead=bed;
    ceiling.visible=bed;
    wall.visible=!bed;
    if(next)prepare(next);
    if(comet)(bed?ceiling:wall).add(comet);
    from=[whale,rail];
    mode=next;
    started=performance.now();
  }
  function advance(now){
    const elapsed=now-started;
    const f=T.MathUtils.smootherstep(elapsed,0,980);
    whale=T.MathUtils.lerp(from[0],mode===1?1:0,f);
    rail=T.MathUtils.lerp(from[1],mode===2?1:0,f);
    const power=whale+rail;
    if(sky){
      sky.visible=power>0;
      sky.opacity=.964*power;
      dial.opacity=power;
      reflections.opacity=.39*power;
      // A single shooting star traverses the newly lit slide, then rests.
      const flight=T.MathUtils.clamp((elapsed-685)/1470,0,1);
      comet.visible=!!mode&&(held||flight>0&&flight<1);
      comet.rotation.z=-.275;
      comet.material.opacity=held?1:Math.sin(Math.PI*flight);
      comet.scale.setScalar(held?1.32:1);
      if(held)comet.position.set(mode===2?-.168:.048,.222,.001);
      else comet.position.set(-.58+.834*flight,.275-.235*flight,.001);
      // Composite the two translucent prints without a dip in luminance.
      if(pictures[1]){
        pictures[1].opacity=whale/Math.max(.00001,1-rail);
        pictures[1].visible=whale>0;
      }
      if(pictures[2]){
        pictures[2].opacity=rail;
        pictures[2].visible=rail>0;
      }
      crown.color.lerpColors(ice,peach,rail).lerp(honey,1-power);
      spill.color.copy(crown.color);
      spill.intensity=.84*power;
      haze.color.copy(crown.color);
      haze.opacity=.36+.34*power;
    }
    if(elapsed>=(mode?2155:980))started=-Infinity;
    return power;
  }
  return {select,advance,moving:()=>started!==-Infinity,hold(value){held=value;}};
}
