import * as T from 'three';
import { createKit } from './kit.js';
import { enamel, letter } from './coastArt.js';
import { seeded } from './coastSky.js';
import { jellyfish } from './reefJelly.js';
import { scatter, fronds } from './reefGarden.js';
import { trackLength } from './moonLayout.js';

const {cos,sin,PI}=Math,tau=PI*2;
const iron='#203453',copper='#ab5a34',gold='#e6934b';
function arch(scene){
  const k=createKit(),{fixed,box,mesh,lit}=k;
  const dial=lit('#ffe6a7'),blue=lit('#54ffee');
  for(const [r,t,tint] of [[4.2,.19,iron],[4.067,.042,dial],[4.57,.05,copper],[3.73,.046,blue],[4.63,.043,dial]]){
    mesh(fixed,new T.TorusGeometry(r,t,6,80),tint,0,0,0);
  }
  for(let i=0;i<80;i++){
    const a=i*tau/80;
    const r=i%5?4.39:4.26;
    box(sin(a)*r,cos(a)*r,0,i%5?.046:.123,i%5?.297:.77,.099,i%5?gold:dial).rotation.z=-a;
    if(i%10===0)box(sin(a)*3.91,cos(a)*3.91,.15,.409,.409,.153,blue).rotation.z=PI/4-a;
  }
  k.bake(20);
  const portals=Array.from({length:9},(_,j)=>{
    const group=fixed.clone();
    group.position.set(0,1.35,-30-j*8.9);
    scene.add(group);
    return group;
  });
  return distance=>{
    for(const [j,group] of portals.entries()){
      const dz=group.position.z+distance;
      group.visible=Math.abs(dz)<114;
      group.rotation.z=(j%2?1:-1)*distance*.008;
    }
  };
}

function permanentWay(parent){
  const k=createKit(),{fixed,box,lit}=k;
  const edge=lit('#ffb073'),ice=lit('#66fff4');
  for(const s of [-1,1]){
    box(.774*s,-.84,0,.131,.217,23.98,iron);
    box(.774*s,-.722,0,.134,.021,23.98,edge);
    box(1.378*s,-1.246,0,.33,.68,24,iron);
    box(1.535*s,-.874,0,.033,.03,23.99,ice);
    for(let i=0;i<4;i++){
      const z=i*6-9;
      box(s*1.68,-.894,z,.286,.22,.61,copper);
      box(s*1.68,-.735,z,.183,.121,.524,edge);
    }
  }
  for(let i=0;i<32;i++)box(0,-.969,i*.75-11.66,2.985,.162,.253,'#533247');
  k.bake(32);
  const segments=Array.from({length:15},(_,j)=>{
    const seg=j?fixed.clone():fixed;parent.add(seg);return seg;
  });
  return distance=>{
    for(let i=0;i<segments.length;i++)segments[i].position.z=(i-7)*24+distance%24;
  };
}

function reefStation(world){
  const k=createKit(),{fixed,lit,box,rod,panel,glow}=k;
  const lamp=lit('#ffdf9c'),light=glow('#ff8f3a',.74);
  box(3.08,-.334,0,2.92,.596,19,iron);
  box(1.806,-.037,0,.145,.037,18.99,lamp);
  for(let i=-2;i<=2;i++){
    rod(3.76,1.84,4*i,.081,3.86,iron);
    box(3.75,3.685,i*4,.423,.081,1.221,copper);
    for(const s of [-1,1]){
      rod(3.76,3.398,4*i+s*.42,.123,.481,lamp);
      panel(3.61,3.398,4*i+s*.42,2,2,light,-PI/2);
    }
  }
  box(3.65,1.586,2,.134,1.26,3.21,iron);
  panel(3.567,1.586,2,3.07,1.151,enamel(840,328,(c,w,h)=>{
    c.fillStyle='#fff1ce';c.fillRect(0,0,w,h);
    c.fillStyle='#116859';c.fillRect(0,231,w,112);
    letter(c,'海 月 駅',420,148,132,iron,'serif');
    letter(c,'K U R A G E',420,203,31);
    letter(c,'星 見 台　→',654,297,42,'#ffecc4');
  }),-PI/2);
  k.bake(20);world.add(fixed);
  const rand=seeded(973),rocks=[],leaves=[],sprigs=[];
  for(let i=0;i<59;i++){
    const s=i%2?1:-1,x=(6.72+rand()*5.54)*s,z=11-rand()*97;
    const y=-2.4+rand()*6.4;
    rocks.push([x,y-5.2,z,2.3,5.44,2.48,'#164763',rand()]);
    leaves.push([x-.92*s,y-.52,z,1.42,1.5+rand()*2,1.22,i%3?'#20e6c9':'#ffbf79',rand()]);
    sprigs.push([x-1.43*s,y-.921,z+.157,1.51,1.865,1.81,i%2?'#ff8e6f':'#f85ca3',rand()]);
  }
  scatter(world,new T.DodecahedronGeometry(1),rocks);
  scatter(world,fronds('kelp'),leaves);
  scatter(world,fronds('coral'),sprigs);
  const passengers=jellyfish(world,[
    [2.32,3.22,-10.428,.555],[.89,2.52,-12.043,1.036],[-2.19,.967,-10.173,.642],
    [-1.56,3.32,-13.258,1.19],[-4.41,1.947,-3.86,.706],[-2.07,4.815,-6.07,1.267],
    [-2.1,3.23,-23.06,1.22],[2.8,3.88,-29.21,1.054]
  ]);
  return (distance,t)=>{
    passengers.swim(t*19,.85);
    for(const [i,bell] of passengers.bells.entries()){
      const dz=distance+bell.position.z;
      // Peel away from the loading gauge before the carriage reaches them.
      const lift=T.MathUtils.smoothstep(dz,-10,-6.35);
      bell.position.y+=lift*3.57;
      bell.position.x+=Math.sign(bell.position.x)*lift*2.027;
    }
  };
}

function city(world){
  const k=createKit(),{box,fixed,mesh,lit,rod,glow,panel}=k;
  const rand=seeded(5672),lamps=[lit('#ffc66b'),lit('#ffebaf'),lit('#ffa76f')];
  const hill=new T.IcosahedronGeometry(1,1),roof=new T.ConeGeometry(1,1,4);
  function mound(x,y,z,w,h,d,tint){
    mesh(fixed,hill,tint,x,y,z).scale.set(w,h,d);
  }
  for(let i=0;i<52;i++){
    const a=i*tau/52,r=76+rand()*24,h=6+rand()*12;
    const x=cos(a)*r;
    mound(Math.sign(x)*Math.max(21,Math.abs(x)),-8,sin(a)*r,14,h,12,i%2?'#284772':'#362f68');
  }
  const houses=['#704562','#375275','#526792','#895165','#373762'];
  const windows=Array.from({length:3},(_,j)=>enamel(144,192,(c,w,h)=>{
    c.fillStyle=houses[j];c.fillRect(0,0,w,h);
    for(let a=0;a<5;a++)for(let b=0;b<6;b++){
      c.fillStyle=rand()>.37?['#ffca70','#ffdf94','#ff9757'][j]:'#182947';
      c.fillRect(8+27*a,9+30*b,14,18);
    }
  }));
  for(let i=0;i<29;i++){
    const a=5.46+i*2.4,r=21+rand()*55;
    const x=Math.sign(cos(a))*Math.max(21,Math.abs(cos(a)*r)),z=sin(a)*r;
    const b=-6-rand()*7+Math.sin(i*3.22)*3;
    mound(x,b-9,z,17,10,16,i%2?'#273061':'#212e52');
    for(let j=0;j<18;j++){
      const u=rand()*tau,v=Math.sqrt(rand())*12.87;
      const px=x+cos(u)*v,pz=z+sin(u)*v;
      const h=1.63+rand()*6.5,y=b-1.95-.039*v*v;
      const w=1.39+rand()*1.801,d=1.67+rand()*1.7;
      box(px,y+h/2,pz,w,h,d,windows[j%3],u);
      if(j%3)box(px,y+h,pz,w+.24,.23,d+.19,iron,u);
      else mesh(fixed,roof,iron,px,y+h+.58,pz).scale.set(w*.862,1.29,d*.86);
    }
  }
  // Copper domes and a clock tower on a floating rocky outcrop.
  const stone='#625375',patina='#28828a';
  const shine=glow('#ff8e3e',.624);
  function spire(x,y,z,scale){
    const w=scale;
    box(x,y+3*w,z,2*w,6*w,2*w,stone);
    for(let j=0;j<4;j++){
      box(x,y+(j+1)*1.47*w,z,2.245*w,.132*w,2.245*w,gold);
      for(const s of [-1,1]){
        box(x+s*.42*w,y+(.87+j*1.47)*w,z+1.017*w,.32*w,.716*w,.048*w,lamps[j%3]);
        box(x+w*1.017,y+(.87+j*1.47)*w,z+s*.42*w,.048*w,.716*w,.32*w,lamps[j%3]);
      }
    }
    mesh(fixed,new T.ConeGeometry(w*1.535,3.326*w,8),patina,x,y+7.615*w,z);
    rod(x,y+9.29*w,z,.052*w,1.51*w,gold);
    mesh(fixed,hill,lamps[1],x,y+10.14*w,z).scale.setScalar(.176*w);
    panel(x,y+10.14*w,z+.22*w,3.58*w,3.58*w,shine);
  }
  for(const [x,y,z] of [[-17,-1,-31],[28,2,-56],[-26,1,-90],[19,-3,39]]){
    mound(x,y-3.21,z,8.78,3.773,6.41,'#2e4566');
    spire(x,y,z,1.612);spire(x+3.28,y,z-.66,.884);spire(x-2.98,y,z+.52,.731);
    for(let i=0;i<34;i++){
      const u=i*tau/34;
      mesh(fixed,hill,lamps[0],x+6.51*sin(u),y-1.1,z+4.68*cos(u)).scale.setScalar(.109);
    }
  }
  k.bake(38);world.add(fixed);
}

export function buildLine(scene){
  const track=permanentWay(scene);
  const road=new T.Group(),sea=new T.Group(),hills=new T.Group();
  scene.add(road);road.add(sea,hills);hills.position.z=-trackLength;
  const swim=reefStation(sea),rings=arch(road);
  city(hills);
  return (distance,t)=>{
    road.position.z=distance;
    track(distance);rings(distance);
    sea.visible=distance<115;
    hills.visible=distance>27;
    if(sea.visible)swim(distance,t);
  };
}
