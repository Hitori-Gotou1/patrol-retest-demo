// The footpath and the gallery share X/Z. Only the door connects the floors.
export const towerX=-1.25, towerZ=-6.4, galleryY=6.22;
const pier=[-3.53,3.53,-10.37,10.99];
export const gallery={
  bounds:[towerX-2.01,towerX+2.17,towerZ-2.01,towerZ+2.01],
  obstacles:[[towerX,towerZ,2.15,2.48],[towerX,towerZ,2.48,2.15]],
  height:galleryY
};
export const lookout={x:.905,z:-7.84,yaw:-.49,pitch:-.292,upper:true};
const post=[-1.6,3.3,.63,.62,1.53];
const lamp=[2.99,-2.48,.57,.6,1.6];
export const cape={
  gallery,
  items:{tower:[towerX,towerZ,3.28,3.28,10],post,lamp},
  bottom:{},
  labels:{tower:'白灯塔',post:'海边邮筒',lamp:'引航灯'},
  anchors:{tower:[towerX,1.29,-4.68],post:[post[0],1.18,post[1]+.32],lamp:[lamp[0],1.34,lamp[1]]},
  stageY:()=>0,
  bounds:pier,
  obstacles:[
    [towerX,towerZ,3.45,2.18],[towerX,towerZ,2.94,2.96],[towerX,towerZ,2.12,3.54],
    [towerX,-4.59,1.71,.56],post,lamp,
    ...[-1,1].map(s=>[s*3,4.24,2,13.6]),
    [-1.61,4.59,.69,1.68],[1.68,6.97,.61,1.93],
    [1.68,1.42,.58,1.47],[-1.65,-.163,.55,1.82],
    [-3.22,-3.94,.92,2.2],[2.86,-9.82,1.59,1.48]
  ],
  presets:{
    start:['栈桥',.68,10.78,.094,.133],
    tower:['塔门',-1.25,-1.42,0,-.067],
    post:['邮筒',-.36,5.39,.53,-.216],
    lamp:['引航灯',.052,-2.44,-1.562,-.081],
    pier:['泊位',1.1,9.9,-0.4968,-0.1489],
    deck:['塔顶',lookout.x,lookout.z,lookout.yaw,lookout.pitch]
  },
  landmarks:{start:[.1,9.63],tower:[-3.91,-4.09],post:[-3.4,3.07],lamp:[4.42,-3.23],pier:[4.7,2.51],deck:[-.98,-9]},
  modes:['落日岬','月下港'],
  minHalfWidth:.568,
};
export function clearFooting(x,z,upper){
  const {bounds:[l,r,b,f],obstacles}=upper?gallery:cape;
  return x>=l&&x<=r&&z>=b&&z<=f&&!obstacles.some(([a,c,w,d])=>Math.abs(a-x)<w/2+.22&&Math.abs(c-z)<d/2+.22);
}
export const crossing=12;
export function passageFrame(frame){
  const at=frame?.at;
  if(!Number.isFinite(at)||at<0||at>1)return {at:0,out:false};
  return {at,out:at===1||at>0&&frame.out===true};
}
export function vessel(at){
  const d=at*at*(3-2*at), wake=4*at*(1-at);
  return {x:5.02+5.81*(1-d)**2,z:-26.8+29.47*d,
    yaw:-Math.atan(11.62/29.47*(1-d)),wake};
}
// One bounded passage. Freeze the last frame that was actually drawn rather
// than advancing a wall clock while the map or the camera covers the water.
export function createPilot(paint,report=()=>{}){
  let at=0,out=false,start=null,origin=0;
  function settle(frame){
    ({at,out}=passageFrame(frame));
    start=null;paint(at);report(at,out,false);
  }
  function hold(){if(start!==null)settle({at,out});}
  function signal(reduced){
    if(start!==null)return hold();
    if(reduced){
      const next=out ? (at>.5 ? .5 : 0) : (at<.5 ? .5 : 1);
      return settle({at:next,out});
    }
    origin=at;start=performance.now();
    report(at,out,true);
  }
  function advance(now){
    if(start===null)return false;
    if(!Number.isFinite(now)){hold();return false;}
    const t=Math.max(0,(now-start)/(1000*crossing));
    at=out?Math.min(at,origin-t):Math.max(at,origin+t);
    if(at<=0&&out||at>=1&&!out){
      settle({at:out?0:1});
      return false;
    }
    paint(at);
    return true;
  }
  return {signal,hold,advance,settle,get running(){return start!==null;},get frame(){return {at,out};}};
}
