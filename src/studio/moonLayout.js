import { coastPosition } from './coastLayout.js';
import { ease, range } from './diveLayout.js';

export const moonSeconds=25, arrival=.72, crossing=.87;
export const lineFrames=[{at:.3,label:'星门'},{at:.49,label:'云海'},{at:arrival,label:'星见台'}];
export const skyFrames=[{at:.802,label:'初见'},{at:crossing,label:'星鲸'},{at:.912,label:'鲸尾'}];
const stills=[.13,...lineFrames.map(f=>f.at),...skyFrames.map(f=>f.at),1];
const half=Math.PI/2;
const cabinEdge=1.17;
export const onPier=pose=>pose.x>cabinEdge;
export const pierPoints=['view','bell','post','return'];
const doorPanels=[-1,1].map(sign=>[1.45,sign*3.55,.13,5.12,3.2]);
const seats=[-1,1].flatMap(s=>[-1,1].map(d=>[s*1.15,d*2.608,.542,2.72,.964]));
const lever=[0,-3.17,.46,.5,1.33];
const lights=[-1.355,0,.194,.498,.66];
const bell=[3.7,-4.88,.62,.62,1.98],post=[7.68,2.28,.92,.74,1.68];
const obstacles=[...seats,lever,lights,...doorPanels];
const cabinBounds=[-1.16,cabinEdge,-5.57,5.51];

export const moon={
  items:{lever,lights,chart:[0,5.754,1.53,.16,.85],exit:[0,5.754,1.16,.16,1.78],
    gate:[1.45,0,.16,1.91,2.38],bell,post},
  bottom:{lights:1.055,chart:1.82},
  anchors:{lever:[0,1.168,-3.11],bell:[3.7,1.47,-4.88],lights:[-1.24,1.42,0],
    post:[7.68,1.268,1.94],chart:[0,2.21,5.65],exit:[0,1.29,5.65]},
  labels:{lever:'发车柄',lights:'壁灯',chart:'旅行图',exit:'回萤火号',gate:'车门',bell:'唤鲸钟',post:'星空邮筒'},
  bounds:[-1.16,8.62,-5.57,5.51],
  obstacles:[...obstacles,bell,post,[4.23,4.86,3.09,.77],[8.52,-4.93,.59,.7],[2.37,-5.39,.47,.53]],
  stageY:()=>0,
  presets:{
    start:['车厢',0,1.175,0,-.074],
    nose:['展望窗',0,-5.136,0,.065],
    gate:['车门',0,0,-half,.007],
    lights:['壁灯',0,0,half,-.094],
    chart:['旅行图',0,3.496,Math.PI,.296],
    view:['观星栏',5.52,-2.997,0,.151],
    bell:['唤鲸钟',3.7,-3.09,0,-.083],
    post:['邮筒',7.68,.66,Math.PI,-.153],
    return:['回望列车',6.438,.175,half,.017]
  },
  landmarks:{start:[-.42,1.85],nose:[-.41,-5.43],gate:[1.84,-.484],lights:[-2.67,-.63],chart:[-.445,5.14],
    view:[6.41,-3.05],bell:[3.78,-5.56],post:[8.46,2.8],return:[6.32,-.049]},
  // Follow the aisle only on clear approaches. Map jumps or an approach
  // from a different corner of the room should never clip through a bench.
  approach(name,{x,z}){
    const [,tx,tz,yaw,pitch]=this.presets[name];
    const distance=Math.hypot(tx-x,tz-z);
    if(distance<.1)return null;
    const route=point=>({yaw,pitch,point,duration:Math.min(1050,410+distance*109)});
    const mix=(from,to,t)=>from+(to-from)*t;
    if((name==='nose'||name==='start')&&Math.abs(x)<=.65&&z<=1.2){
      const side=x<0?-1:1;
      // The lever and seats narrow the aisle to 0.45 .. 0.659 m.
      const lane=z=>.55*ease(range(-z,.87,2.685))*(1-ease(range(-z,3.651,5.136)));
      if(Math.abs(x)<lane(z)-.001)return null;
      return route(t=>{
        const depth=mix(z,tz,t);
        return {x:side*Math.max(Math.abs(x)*(1-t),lane(depth)),z:depth};
      });
    }
    if(name==='view'&&x>3.31&&x<6.32&&z>=-3.58&&z<=-2.58){
      return route(t=>({x:mix(x,tx,t),z:mix(z,tz,t)}));
    }
    if((name==='view'&&Math.abs(x)<.12&&z>=-.38&&z<=1.21)||
      (name==='start'&&x>=5&&x<=5.9&&z>=-3.47&&z<=-2.22)){
      const inside=name==='view';
      return route(t=>{
        const lateral=mix(x,tx,t);
        return {x:lateral,z:(inside?z:tz)*(1-ease(range(lateral,0,1.04)))+
          (inside?tz:z)*ease(range(lateral,1.79,inside?tx:x))};
      });
    }
    return null;
  },
  modes:['琥珀灯','观星灯'],minHalfWidth:.602,far:151
};
export const closedCoach={...moon,bounds:cabinBounds,obstacles};
export function validMoonPose(pose,t){
  const {x,z}=pose;
  const floor=t>=arrival?moon:closedCoach;
  const [left,right,back,front]=floor.bounds;
  return x>=left&&x<=right&&z>=back&&z<=front&&
    !floor.obstacles.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+.22&&Math.abs(z-cz)<d/2+.22);
}
export function moonLabel(t){
  if(t<.19)return '海月站';
  if(t<.4)return '穿过星门';
  if(t<.64)return '云海天桥';
  if(t<.77||t>.955)return '星见台';
  return t<.91?'星鲸巡游':'星鲸远行';
}
export function moonAction(t,running,reduced){
  if(running)return '暂停';
  if(!t)return '发车';
  if(t<arrival)return reduced?(t<.3?'去星门':t<.49?'穿云':'到星见台'):'继续行驶';
  if(t===arrival)return '摇铃唤鲸';
  if(t===1)return '再唤星鲸';
  if(t<crossing)return reduced?'看星鲸':'继续唤鲸';
  return reduced&&t>crossing?'送别星鲸':'目送星鲸';
}

export const trackLength=182;
export function railFrame(t){
  const distance=trackLength*ease(range(t,0,.68));
  return {distance,sky:ease(range(t,.262,.411)),open:ease(range(t,.68,arrival))};
}

// One clock for the rolling stock, landscape, signal and celestial wildlife.
// Dwell at the platform and under the moon until the next deliberate cue.
export function createMoonRide(paint,report=()=>{}){
  let t=0,origin=null,until=0;
  function seek(at){
    t=coastPosition(at);
    origin=null;
    paint(t);
    report(t,false);
  }
  function toggle(reduced){
    if(origin!==null)return seek(t);
    if(t===1)t=arrival;
    if(reduced)return seek(stills.find(mark=>mark>t));
    until=t<arrival?arrival:t<crossing?crossing:1;
    origin=performance.now()-t*1000*moonSeconds;
    paint(t);
    report(t,true);
  }
  function advance(now){
    if(origin===null)return;
    if(!Number.isFinite(now))return seek(t);
    const next=(now-origin)/(1000*moonSeconds);
    if(next>=until)return seek(until);
    t=Math.max(t,next);
    paint(t);
  }
  return {toggle,advance,seek,get position(){return t;},get running(){return origin!==null;}};
}
