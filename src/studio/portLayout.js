import { tracks } from './layout.js';

export const sets=['星海列车','落日夜街','花见山'];
export const animals={guitar:'兔子吉他手',bass:'猫咪贝斯手',drums:'小熊鼓手',mic:'狐狸主唱'};
export const bit=id=>1<<tracks.findIndex(t=>t.id===id);
export const bandMask=parts=>tracks.reduce((mask,t,i)=>mask|(parts.includes(t.id)?1<<i:0),0);
export const validBill=frame=>!!frame&&Number.isInteger(frame.set)&&!!sets[frame.set]&&
  Number.isInteger(frame.band)&&frame.band>=0&&frame.band<16;

// Coordinates are shared by the toy pedestals and the clock's circular aperture.
export const clockY=3.82, clockZ=-6.26, radius=3.41;
export const players=[
  {id:'guitar',x:-1.995,y:1.666,z:-7.29,s:.985},
  {id:'bass',x:1.995,y:1.666,z:-7.29,s:1.015},
  {id:'drums',x:0,y:3.51,z:-8.22,s:1.04},
  {id:'mic',x:0,y:.934,z:-7.297,s:1.044}
];
export const port={
  items:{
    dial:[0,clockZ,7.11,.13,7.11],
    wheel:[-5.46,-.79,1.54,.91,2.16],
    lensBox:[5.32,1.34,1.05,1.14,1.88],
    wharf:[0,9.08,3.56,.28,2.68],
    lights:[4.62,5.68,.72,.72,3.56],
  },
  labels:{wheel:'换景机',lensBox:'照相机',wharf:'鲸渡口',lights:'街灯'},
  anchors:{wheel:[-5.46,1.55,-.13],lensBox:[5.31,1.62,1.98],lights:[4.62,2.93,5.68],wharf:[0,1.04,8.8]},
  bottom:{dial:.26},
  obstacles:[
    [-5.46,-.79,1.51,1.12],[5.32,1.34,1.06,1.13],
    ...[-1,1].flatMap(s=>[[4.62*s,5.68,.5,.5],[4.55*s,-4.45,.5,.5],
      [6.48*s,0,1.1,15],[5.82*s,6.63,1.07,1.67],[5.72*s,-5.01,1.25,1.6],
      [4.26*s,8.36,4.99,.96]])
  ],
  presets:{
    start:['钟楼广场',0,7.32,0,.259],
    front:['前排',0,1.966,0,.263],
    wheel:['换景铺',-1.224,-.102,1.41,.058],
    portrait:['照相馆',1.278,1.787,-1.46,.052],
    wharf:['鲸渡口',0,5.17,Math.PI,.056],
    alley:['街灯',2.95,3.527,-2.483,.348],
  },
  landmarks:{start:[-2.55,6.28],front:[0,-5.67],wheel:[-5.46,-.79],portrait:[5.52,.34],
    wharf:[1.98,8.24],alley:[5.35,4.805]},
  bounds:[-5.62,5.62,-5.34,8.229],stageY:()=>0,far:438,minHalfWidth:.567,
  modes:['晴昼','灯夜']
};
export function inSquare(p){
  const [left,right,north,south]=port.bounds;
  return p.x>=left&&p.x<=right&&p.z>=north&&p.z<=south&&!port.obstacles.some(([x,z,w,d])=>
    Math.abs(p.x-x)<w*.5+.22&&Math.abs(p.z-z)<d*.5+.22);
}
export function portLabel(p,open){
  if(Math.cos(p.yaw)<-.61&&p.z>2.3)return '鲸渡口';
  if(Math.sin(p.yaw)>.65)return '换景铺';
  if(Math.sin(p.yaw)<-.65)return '照相馆';
  return open?'发条剧场':'钟楼广场';
}

// The clock, its shutters and the performers share this reversible playhead.
// Settling for a photo or reduced motion always selects the same tableau.
export function curtain(){
  let value=0,target=0,last=0;
  return {
    set(open,now){
      if(target===Number(open))return;
      target=Number(open);
      last=now;
    },
    advance(now){
      if(!Number.isFinite(now))value=target;
      if(value!==target){
        const delta=Math.max(0,now-last)/2620;
        value+=Math.sign(target-value)*Math.min(Math.abs(target-value),delta);
        last=Math.max(last,now);
      }
      return value;
    },
    get value(){return value;},
    get moving(){return target!==value;}
  };
}

// Treat the paintings as one continuous roll. A second press while sliding
// retargets the visible roll instead of snapping to the next full painting.
export function createRoll(){
  let from=0,position=0,target=0,start=0;
  const count=sets.length;
  function advance(now){
    if(target===position)return false;
    const progress=Math.min(1,Math.max(0,(now-start)/986));
    if(progress===1){
      position=target=target%count;
      return false;
    }
    position=from+(target-from)*progress*progress*(3-2*progress);
    return true;
  }
  return {
    advance,
    choose(id,instant,now){
      if(instant){position=target=id;return;}
      if(id===target%count)return;
      start=now;
      from=position;
      // Keep queued motion below a single full revolution.
      target=id+count*Math.ceil((position-id)/count);
    },
    offset(i){return ((i-position+1)%count+count)%count-1;}
  };
}
