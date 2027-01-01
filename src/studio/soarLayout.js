import { clamp } from './layout.js';

const {cos,sin,atan2,hypot,PI}=Math;
const limit=83, floor=-5, ceiling=30;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const shortest=angle=>atan2(sin(angle),cos(angle));
const polar=(radius,yaw)=>[-radius*sin(yaw),-radius*cos(yaw)];

// The bell mouth is outside the flight circle, and outside even the
// longest chase camera arm. Keep the foreground clear from every heading.
export const islands=[
  {id:'mill',name:'风车丘',mark:'风',yaw:.538,alt:4,ink:'#f9ae48'},
  {id:'clock',name:'时钟港',mark:'时',yaw:-.586,alt:13,ink:'#65edef'},
  {id:'bloom',name:'樱之庭',mark:'花',yaw:-2.308,alt:7,ink:'#ff84b7'}
].map((isle,i)=>{
  const [x,z]=polar(106,isle.yaw);
  return {...isle,bit:1<<i,x,z,y:isle.alt+2.55};
});
export const byId=id=>islands.find(item=>item.id===id);
export const ringCount=mask=>islands.filter(({bit})=>mask&bit).length;
const presets={start:['云上起点',0,60,0,-.028],arch:['望虹湾',-2,-23,-.014,.156],survey:['云海上空',-48,20,-.733,-.284]};
const landmarks={start:[34,72],arch:[0,-2],survey:[-48,44]};
for(const {id,name,yaw} of islands){
  const [x,z]=polar(72,yaw);
  presets[id]=[name,x,z,yaw,.068];
  landmarks[id]=[x,z+(z>0?-23:21)];
}
export const soar={
  items:{},bottom:{},anchors:{},labels:{},presets,landmarks,
  bounds:[-limit,limit,-limit,limit],obstacles:[],stageY:()=>0,
  modes:['晴空','星夜'],minHalfWidth:.543,far:470,
  arrive(id,p){
    Object.assign(p,{alt:byId(id)?.alt??({start:11,arch:12,survey:29})[id],
      rings:p.rings??0,front:p.front??false,beat:0});
  }
};
export function flightPose(id){
  const [,x,z,yaw,pitch]=presets[id];
  const p={x,z,yaw,pitch,seated:false};
  soar.arrive(id,p);
  return p;
}
export function validFlight(p){
  return Number.isFinite(p.alt)&&p.alt>=floor&&p.alt<=ceiling&&hypot(p.x,p.z)<=limit+.00001&&
    Number.isInteger(p.rings)&&p.rings>=0&&p.rings<=7&&typeof p.front==='boolean'&&
    Number.isFinite(p.beat)&&p.beat>=0&&p.beat<2*PI;
}
export function nearBell(p){
  return islands.find(b=>hypot(p.x-b.x,p.z-b.z,(p.alt-b.alt)*1.83)<48);
}
export function atVista(p){
  return p.rings===7&&hypot(p.x-presets.arch[1],p.z-presets.arch[2],p.alt-12)<3&&
    Math.abs(shortest(p.yaw-presets.arch[3]))<.19&&Math.abs(p.pitch-presets.arch[4])<.12;
}
export function skyLabel(p){
  if(nearBell(p))return nearBell(p).name;
  if(p.rings===7&&hypot(p.x-presets.arch[1],p.z-presets.arch[2])<18)return '望虹湾';
  return p.alt>=24?'云海上空':'风铃群岛';
}
export function nextIsland(mask,near){
  const here=byId(near);
  if(here&&!(mask&here.bit))return near;
  return islands.find(i=>!(mask&i.bit))?.id??'arch';
}

function displace(p,x,z,y){
  const scale=Math.max(1,hypot(x,z)/limit);
  x/=scale;z/=scale;
  const alt=clamp(y,floor,ceiling);
  p.beat=(p.beat+.169*hypot(p.x-x,p.z-z,p.alt-alt))%(PI*2);
  Object.assign(p,{x,z,alt});
}
// Pitch has a level band, so a small look up doesn't send the whale
// climbing. Manual movement stops on release even during a guided arc.
export function steer(p,side,forward,distance){
  const s=sin(p.yaw),c=cos(p.yaw);
  const climb=clamp(Math.sign(p.pitch)*Math.max(0,Math.abs(p.pitch)-.09)*1.59,-1.14,1.14);
  const step=distance/Math.max(1,hypot(side,forward)),ahead=forward*cos(climb);
  displace(p,p.x+(side*c-ahead*s)*step,p.z-(side*s+ahead*c)*step,p.alt+forward*sin(climb)*step);
}

export function createFlight(){
  let leg=null;
  function cancel(){leg=null;}
  function go(p,id,reduced,now=performance.now()){
    if(!presets[id])return;
    const to=flightPose(id);
    const distance=hypot(to.x-p.x,to.z-p.z,to.alt-p.alt);
    const duration=clamp(890+distance*34,890,5800);
    const direction=atan2(p.x-to.x,p.z-to.z);
    const turn=shortest(direction-p.yaw)*smooth((distance-17)/45);
    const sweep=shortest(to.yaw-p.yaw-turn);
    leg={from:{...p},to,id,start:now,duration,turn,sweep,distance};
    if(reduced)advance(p,now+duration,true);
  }
  function advance(p,now,reduced){
    if(!leg)return false;
    const {from,to,start,duration,turn,sweep,distance}=leg;
    const t=reduced?1:clamp((now-start)/duration,0,1);
    const k=smooth(t);
    const arc=sin(k*PI)*Math.min(distance*.071,10);
    displace(p,mix(from.x,to.x,k),mix(from.z,to.z,k),mix(from.alt,to.alt,k)+arc);
    const delay=.42*smooth(distance/43);
    p.yaw=from.yaw+turn*smooth(t/.38)+sweep*smooth((t-delay)/(1-delay));
    p.pitch=mix(from.pitch,to.pitch,k)-arc*.009;
    if(t===1){
      p.yaw=to.yaw;p.pitch=to.pitch;leg=null;
    }
    return !!leg;
  }
  return {go,advance,steer,cancel,get destination(){return leg?.id??'';}};
}
