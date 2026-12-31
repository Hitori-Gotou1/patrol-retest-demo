import { coastPosition } from './coastLayout.js';

export const diveSeconds=25;
export const platform=.4, doors=.76;
export const diveFrames=[
  {at:.16,label:'蓝洞'},{at:platform,label:'海月站'},{at:doors,label:'开门'}
];
const stops=[.16,platform,.532,doors,.88,1];
const consoleBlock=[0,-1.765,3.04,.82,1.025];
export const dive={
  items:{
    trainDoor:[-.69,-14.34,1.926,.38,2.774],
    ballast:[0,-1.54,.64,.49,1.35],scope:[-.93,-1.72,.62,.38,.58],
    depth:[.93,-1.72,.58,.38,.58],hatch:[0,3.38,2.04,.31,2.69],
    lights:[1.97,1.513,.23,.68,.85]
  },
  bottom:{ballast:0,scope:.71,depth:.71,lights:1.02},
  anchors:{ballast:[0,1.185,-1.51],scope:[-.93,1.056,-1.58],depth:[.93,1.056,-1.58],hatch:[0,1.41,3.23],lights:[1.89,1.43,1.513]},
  labels:{trainDoor:'列车门',ballast:'操纵杆',scope:'声呐屏',depth:'深度表',hatch:'回廊舱门',lights:'舱灯'},
  bounds:[-1.65,1.65,-1.09,2.88],
  obstacles:[consoleBlock,[1.98,1.513,.32,.72]],
  stageY:z=>.293*ease(range(-z,.192,.961)),
  presets:{
    start:['驾驶位',0,1.12,0,-.132],
    glass:['前窗',0,-.975,0,.037],
    scope:['声呐屏',-.78,-.04,.093,-.266],
    depth:['深度表',.78,-.04,-.093,-.266],
    lights:['舱灯',.72,1.513,-Math.PI/2,-.04],
    hatch:['舱门',0,1.63,Math.PI,-.073]
  },
  landmarks:{start:[-.47,1.04],glass:[0,-3.22],scope:[-2.21,-1.26],depth:[2.21,-1.26],lights:[2.59,1.712],hatch:[-.21,3.14]},
  // Only glide on a clear approach from the central aisle. A direct
  // map jump from behind the switch should not sweep through the wall.
  approach(name,{x,z}){
    if(!['start','glass'].includes(name)||Math.abs(x)>1.38||z>1.7)return null;
    const [,tx,tz,yaw,pitch]=this.presets[name];
    const distance=Math.hypot(x-tx,z-tz);
    if(distance<.1)return null;
    return {yaw,pitch,duration:Math.min(850,370+distance*182),
      point:t=>({x:x+(tx-x)*t,z:z+(tz-z)*t})};
  },
  modes:['暖舱','夜航'],minHalfWidth:.592,far:107
};
export function validDivePose(x,z){
  const [l,r,b,f]=dive.bounds;
  return x>=l&&x<=r&&z>=b&&z<=f&&!dive.obstacles.some(([a,c,w,d])=>Math.abs(x-a)<w/2+.22&&Math.abs(z-c)<d/2+.22);
}
export const range=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
export const ease=t=>t*t*(3-2*t);
export function depthAt(t){
  return 12+108*ease(range(t,0,platform));
}
export function diveLabel(t,rising=false){
  if(t===0)return '浅海 · 海龟';
  if(t<platform)return t>=.1&&t<.24?'蓝洞':rising?'上浮途中':'下潜途中';
  if(t<.48||t>.97)return '海月站';
  if(t<.64)return '电车进站';
  if(t<.81)return '水母下车';
  return '海月站送行';
}
export function diveAction(t,running,reduced,rising){
  if(running)return '暂停';
  if(rising||t===1)return '上浮';
  if(t===0)return '开始下潜';
  if(t<platform)return reduced?'到海月站':'继续下潜';
  if(t===platform)return '接车进站';
  if(t<doors)return reduced?'看水母下车':'继续进站';
  if(t===doors)return '发车送行';
  return reduced?'目送远去':'继续送行';
}

// The train waits for both the arrival and the departure signal. Ascending
// retraces only the water column, never the train and its passengers.
export function createDive(paint,report=()=>{}){
  let t=0,origin=null,begin=0,limit=0,rising=false;
  function seek(at,up=false){
    origin=null;
    t=coastPosition(at);
    rising=!!up&&t>0&&t<=platform;
    paint(t);
    report(t,false,rising);
  }
  function toggle(reduced){
    if(origin!==null)return seek(t,rising);
    if(t===1){t=platform;rising=true;}
    if(reduced)return seek(rising?0:stops.find(mark=>mark>t));
    limit=rising?0:t<platform?platform:t<doors?doors:1;
    origin=performance.now();begin=t;
    report(t,true,rising);
  }
  function advance(now){
    if(origin===null)return;
    if(!Number.isFinite(now))return seek(t,rising);
    const step=Math.max(0,now-origin)/(diveSeconds*1000);
    const next=rising?Math.min(t,begin-step):Math.max(t,begin+step);
    if(rising?next<=limit:next>=limit)return seek(limit);
    t=next;paint(t);
  }
  return {seek,toggle,advance,get rising(){return rising;},get position(){return t;},get running(){return origin!==null;}};
}
