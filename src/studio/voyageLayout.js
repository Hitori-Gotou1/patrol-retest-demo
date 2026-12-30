import { coastPosition } from './coastLayout.js';

const wheel=[0,1.03,1.37,.83,1.62];
const bell=[-1.09,-3.71,.59,.55,.81];
const chart=[0,3.99,1.85,.25,.96];
const light=[1.32,.24,.4,.34,.63];
const sides=[-1,1].flatMap(s=>[
  [s*1.65,2.13,.18,3.98],[s*1.5,.33,.3,.25],
  [s*1.81,-2.18,.64,1.46],[s*2.09,-4.41,1.01,1.31],
  [s*1.75,-5.58,1.27,1.19],[s*1.69,5.59,1.17,.94]
]);
export const voyage={
  items:{wheel,bell,chart,lights:light},
  bottom:{bell:1.04,chart:.73,lights:1.23},
  anchors:{wheel:[0,1.15,1.44],chart:[0,1.19,3.84],bell:[-1.09,1.42,-3.71],lights:[1.32,1.51,.25]},
  labels:{wheel:'船舵',bell:'船钟',chart:'航海图',lights:'舱灯'},
  walls:[[0,4.15,3.38,.1,2.46],...[-1,1].map(s=>[s*1.65,2.13,.11,3.98,2.46])],
  obstacles:[wheel,bell,[0,4.035,3.35,.37],...sides],
  bounds:[-2.126,2.126,-5.9,5.54],
  stageY:()=>0,
  presets:{
    start:['驾驶舱',0,2.76,0,-.151],
    bow:['船头',0,-4.87,0,.072],
    bell:['船钟',-.282,-2.28,.514,-.118],
    chart:['海图',.04,2.42,Math.PI,-.18],
    stern:['船尾',.18,4.69,Math.PI,-.09],
  },
  landmarks:{bow:[.08,-5.42],bell:[-2.43,-2.84],start:[-.28,.37],chart:[2.24,3.33],stern:[-.62,5.83]},
  modes:['琥珀湾','夜光海'],
  minHalfWidth:.55,far:122,
};
export const voyageSeconds=20;
export const moored=.54;
export const voyageFrames=[
  {at:.191,label:'石门'},{at:.77,label:'鲸跃'},{at:.934,label:'尾鳍'}
];
const stops=[voyageFrames[0].at,moored,voyageFrames[1].at,voyageFrames[2].at,1];
export function voyageLabel(at){
  if(!at)return '白灯塔';
  if(at<moored)return at>.14&&at<.35?'海上石门':'星砂丸';
  if(at<.68||at>.97)return '鲸见湾';
  return at<.86?'鲸跃':'尾鳍';
}
export function course(at){
  const p=Math.min(1,at/moored);
  return {distance:46*p*p*(3-2*p),speed:4*p*(1-p),show:Math.max(0,(at-moored)/(1-moored))};
}

// Do not run the encounter on a timer after arriving. The first segment
// moors the ship, and a second deliberate press starts the encounter.
export function createVoyage(paint,report=()=>{}){
  let position=0,start=null,limit=moored;
  function seek(at){
    start=null;
    position=coastPosition(at);
    paint(position);
    report(position,false);
  }
  function toggle(reduced){
    if(start!==null)return seek(position);
    if(position===1)position=moored;
    if(reduced)return seek(stops.find(mark=>mark>position));
    limit=position<moored?moored:1;
    start=performance.now()-position*voyageSeconds*1000;
    report(position,true);
  }
  function advance(now){
    if(start===null)return;
    if(!Number.isFinite(now))return seek(position);
    const next=(now-start)/(1000*voyageSeconds);
    if(next>=limit)return seek(limit);
    position=Math.max(position,next);
    paint(position);
  }
  return {seek,toggle,advance,get position(){return position;},get running(){return start!==null;}};
}
