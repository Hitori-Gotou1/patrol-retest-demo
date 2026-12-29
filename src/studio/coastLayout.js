// The track runs north (-Z). The car, thresholds and platform share a floor.
export const doors = [-6.45, .95];
export const inCar = ({x}) => x < -2.58;
export const carX = -3.96, carZ = -2.75;
const side = [
  [-2.62, 2.32, .13, 1.28, 2.46],
  [-2.62, carZ, .13, 5.94, 2.46],
  [-2.62, -7.82, .13, 1.28, 2.46],
];
const ends = [2.93, -8.43].map(z => [carX,z,2.74,.16,2.46]);
const clock = [1.16, -7.45, .54, .27, .54];
const scope = [2.71, -3.2, .57, .47, 1.58];
const sign = [1.84, 3.15, 2.04, .19, .87];

export const coast = {
  items:{
    tram:ends[0], rear:ends[1], hood:side[0], windows:side[1], tail:side[2],
    nearDoor:[-2.62,doors[1],.09,1.46,2.12], farDoor:[-2.62,doors[0],.09,1.46,2.12],
    couch:[-4.92,carZ,.67,9.42,1.03],
    clock,sign,scope,
  },
  aliases:{rear:'tram',hood:'tram',windows:'tram',tail:'tram',nearDoor:'tram',farDoor:'tram'},
  labels:{tram:'海风号',couch:'靠窗座位',scope:'望远镜',clock:'站钟',sign:'站名牌'},
  bottom:{clock:1.84,sign:1.16},
  anchors:{tram:[-3.96,1.16,3],couch:[-4.64,.56,-2.75],clock:[1.16,2.1,-7.35],sign:[1.77,1.41,3.26],scope:[2.64,1.37,-3.18]},
  obstacles:[
    ...side,...ends,[-5.26,carZ,.12,11.5],
    [-4.97,carZ,.74,9.42],[-2.93,carZ,.63,5.19],
    ...[6.96,-12.46].map(z=>[carX,z,2.85,8.06]),
    [1.84,3.15,2.12,.58],[2.92,4.23,.75,1.92],
    [1.16,-7.48,.26,.28],scope,[2.78,-8.79,.95,3.02],[2.034,-9.788,1.67,.673],[1.16,-10.51,.168,.18],
    [2.91,.47,.69,2.69],[2.91,9.64,.69,2.47],
  ],
  bounds:[-5.04,3.04,-10.65,10.78],
  stageY:()=>0,
  presets:{
    start:['站台',.65,10.69,.187,.016],
    tram:['车头',-1.22,7.58,.535,-.095],
    aisle:['车厢',-3.96,1.18,.203,-.213],
    gate:['上车口',.54,.95,Math.PI/2,-.138],
    scope:['望远镜',.93,-3.2,-Math.PI/2,-.104],
    clock:['站钟',.17,-4.05,-.283,.162],
    sign:['站名牌',1.34,5.86,-.182,.026],
  },
  landmarks:{start:[.55,9.29],tram:[-5.81,3.5],gate:[.36,.55],aisle:[-5.6,-2.8],scope:[3.41,-3.17],clock:[.67,-8.36],sign:[3.79,4.65]},
  seat:{x:-4.22,z:carZ,yaw:-Math.PI/2,pitch:.028},
  minHalfWidth:.574, seatHeight:1.438, stand:[carX,carZ],
  modes:['橘子海','月光海'],
};

// Both ends are the same station. Close the doors before moving. Wrap the
// platform only when it has completely left the camera's far plane.
export const coastSeconds = 24;
export const coastStops = [
  {at:.365,label:'白灯塔'}, {at:.51,label:'帆影湾'}, {at:.655,label:'潮见鸟居'},
];
export function nextScenery(at) {
  return coastStops.find(stop=>stop.at>at)?.at ?? 0;
}
export function coastFrame(at){
  const u=Math.max(0,Math.min(1,(at-.045)/.91));
  const distance=180*u*u*(3-2*u);
  const t=Math.max(0, Math.min(1, Math.min(at,1-at)*27));
  return {distance,closed:t*t*(3-2*t)};
}
export function coastPosition(at){
  return Number.isFinite(at)&&at>=0&&at<=1?at:0;
}

export function createJourney(paint, report=()=>{}){
  let position=0, start=null;
  function seek(at){
    start=null;
    position=coastPosition(at);
    paint(position);
    report(position,false);
  }
  function toggle(reduced){
    if(start!==null)return seek(position);
    if(reduced)return seek(nextScenery(position));
    // Keep the end of a dragged timeline at 24 s until the next lap.
    if(position===1)position=0;
    start=performance.now()-position*coastSeconds*1000;
    report(position,true);
  }
  function advance(now){
    if(start===null)return false;
    if(!Number.isFinite(now)){seek(position);return false;}
    const next=(now-start)/(1000*coastSeconds);
    if(next>=1){seek(0);return false;}
    position=Math.max(position,next);
    paint(position);
    return true;
  }
  return {seek,toggle,advance,get position(){return position;},get running(){return start!==null;}};
}
