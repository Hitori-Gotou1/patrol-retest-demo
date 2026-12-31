import { coastPosition } from './coastLayout.js';

export const reefSeconds=18;
export const species=[
  {id:'shark',label:'鲸鲨',ink:'#2a77ad',hint:'看横贯背部的白点和细线。鲸鲨是鱼，靠鳃呼吸。'},
  {id:'ray',label:'蝠鲼',ink:'#59519d',hint:'抬头看它扇动胸鳍。嘴边那一对头鳍能把水流引向嘴里。'},
  {id:'jelly',label:'水母',ink:'#ba4985',hint:'伞部一收一放，把水往下推。试着在荧光潮中看它舒展开。'},
  {id:'clown',label:'小丑鱼',ink:'#b25824',hint:'找找海葵触手间的白条纹。体表的黏液能帮助它在海葵中生活。'}
];
export const specimen=id=>species.find(item=>item.id===id);
export const ribs=[-7.83,-3.12,1.56,6.32];
export const stations=[
  ['shark',-2.08,-7.42,0],['ray',-2.53,-2.18,Math.PI/2],
  ['jelly',2.53,.61,-Math.PI/2],['clown',-2.53,2.45,Math.PI/2]
];
const items={sub:[-1.818,7.55,.738,.26,1.12],hatch:[0,7.68,2.44,.31,2.78],lights:[1.81,7.55,.59,.26,1.12]};
const labels={sub:'萤火号',hatch:'升降舱',lights:'潮光开关'},bottom={lights:.88,sub:.88},anchors={hatch:[0,1.46,7.5]};
for(const [id,x,z,ry] of stations){
  items[id]=[x,z,ry?.49:1.08,ry?1.08:.49,.56];
  labels[id]=specimen(id).label;
  bottom[id]=.79;anchors[id]=[x,1.13,z];
}
export const reef={
  items,labels,bottom,anchors,stageY:()=>0,
  bounds:[-2.32,2.32,-7.24,7.04],
  obstacles:stations.map(([id])=>items[id]),
  presets:{
    start:['回廊',0,2.51,0,.071],
    shark:['鲸鲨',0,-5.27,0,.139],
    ray:['蝠鲼',0,.48,0,1.162],
    jelly:['水母',1.55,-.81,-Math.PI/2,.132],
    clown:['小丑鱼',-1.55,3.93,Math.PI/2,-.045],
    // Frame the light, wheel and boarding plate even on narrow screens.
    hatch:['升降舱',0,2.93,Math.PI,.057]
  },
  landmarks:{start:[.43,2.75],shark:[0,-6.46],ray:[-2.86,-1.46],jelly:[3.72,-.61],clown:[-3.71,4.57],hatch:[.46,6.36]},
  // At 13 s the tail bends towards the glass. Step back on narrow screens
  // when choosing the viewpoint, never while walking or recalling a print.
  frameView(name,player,aspect){
    if(name!=='shark'||aspect>=1.45)return;
    const step=Math.min(1,(1.45-aspect)/.35);
    player.z+=1.76*step+Math.max(0,.47-aspect)*20;
    player.yaw+=.035*step;
  },
  modes:['日光潮','荧光潮'],minHalfWidth:.598,far:88
};

export function onWalkway(x,z){
  const [l,r,b,f]=reef.bounds;
  return x>=l&&x<=r&&z>=b&&z<=f&&!reef.obstacles.some(([a,c,w,d])=>Math.abs(x-a)<w/2+.22&&Math.abs(z-c)<d/2+.22);
}

// One closed tide. The same normalized clock controls fins, light and bubbles.
// A camera, a dialog or a page exit holds the last painted position.
export function createTide(paint,report=()=>{}){
  let time=0,origin=null;
  function seek(at){
    time=coastPosition(at);
    origin=null;
    paint(time);report(time,false);
  }
  function toggle(reduced){
    if(origin!==null)return seek(time);
    if(time===1)time=0;
    if(reduced)return seek((Math.floor(4*time)+1)/4);
    origin=performance.now()-time*reefSeconds*1000;
    report(time,true);
  }
  function advance(now){
    if(origin===null)return;
    if(!Number.isFinite(now))return seek(time);
    const next=Math.max(time,(now-origin)/(reefSeconds*1000));
    if(next>=1)return seek(1);
    time=next;paint(time);
  }
  return {seek,toggle,advance,get position(){return time;},get running(){return origin!==null;}};
}
