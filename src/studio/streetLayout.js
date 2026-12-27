import { seatX } from './sobaMenu.js';

// B-SIDE shares the street coordinate system. The two short window sections
// leave an open doorway from x=-5.80 to -4.38. Its action is not a collider.
const walls=[
  [-4.45,-5.4,5.2,3.2,6.55], // back of the shop and the viaduct retaining wall
  [-6.875,-1.9,.35,3.8,6.55], [-1.945,-1.9,.19,3.8,6.55],
  [-6.25,0,.9,.12,2.58], [-3.21,0,2.34,.12,2.58],
  [4.45,-3.5,5.2,7,6.55],
];

export const insideShop=({x,z})=>x< -1.85&&z<0;

export const fishWindow={x:6.66,z:6.24,width:3.38};

export const street = {
  items: {
    records: [-3.5,.48,1.54,.88,.8],
    binNight: [-3.964,.74,.41,.06,.38],
    binSea: [-3.5,.74,.41,.06,.38],
    binLast: [-3.036,.74,.41,.06,.38],
    crateTop: [-3.5,.4,1.47,.58,1.17],
    entry: [-5.09,0,1.42,.08,2.38],
    turntable: [-6.16,-1.9,.8,1.56,2.12],
    night: [-5.22,-3.41,.78,.07,.78],
    shelf: [-4.35,-3.41,.78,.07,.78],
    last: [-3.48,-3.41,.78,.07,.78],
    soda: [2.63,.47,1.24,.78,2.05],
    cornerSeat: [seatX[0],.54,.9,1.4,1.34],
    couch: [seatX[1],.54,.94,1.4,1.34],
    lanternSeat: [seatX[2],.54,.94,1.4,1.34],
    fish: [fishWindow.x,fishWindow.z,.026,fishWindow.width,1.59],
    train: [-1.07,-6.85,.76,.44,2.3],
    // Window prints sit just in front of the solid wall. Inside, the rear
    // catalogue sits behind the three jackets so it cannot steal their hits.
    display: [-3.21,.08,2.34,.03,1.68],
    leftDisplay: [-6.25,.08,.9,.03,1.68],
    crates: [-3.05,-.78,1.58,.72,1.42],
    stacks: [-2.25,-2,.48,3.6,1.79],
    catalogue: [-4.35,-3.55,4.7,.12,1.92],
    sleeves: [-1.75,-2.08,.08,2.86,1.38],
    counterLeft: [3.93,.08,.92,.12,1.56],
    counter: [4.85,.08,.92,.12,1.56],
    counterRight: [5.82,.08,1.02,.12,1.56],
    bridge: [0,-9.2,10,2.52,.52],
    carriage: [0,-8.27,10,.32,2.05],
    return: [0,12.38,2,.35,3.35],
  },
  labels: {
    records:'唱片行',entry:'唱片行门口',turntable:'试听台',
    night:'街灯还亮着',shelf:'海风来信',last:'最后一班车',
    soda:'售货机',cornerSeat:'街角席',couch:'中间席',lanternSeat:'灯笼席',train:'电车',fish:'金鱼屋',return:'回排练室'
  },
  presets: {
    start:['街口',0,11.58,0,.092],
    records:['唱片行',-4.2,5.65,0,.05],
    shelf:['店内选碟',-4.35,-.60,0,-.04],
    turntable:['试听台',-4.48,-1.9,Math.PI/2,-.138],
    soda:['售货机',2.63,2.91,0,-.17],
    couch:['面摊',4.25,5.4,-.09,.072],
    fish:['金鱼屋',3.02,fishWindow.z,-Math.PI/2,-.026],
    train:['铁道口',.21,-2.32,.073,.28],
    return:['STARRY',0,6.95,Math.PI,.088]
  },
  anchors: {
    records:[-3.5,.65,.92],entry:[-5.09,1.67,0],turntable:[-5.89,1.045,-1.477],
    night:[-5.22,1.70,-3.41],shelf:[-4.35,1.70,-3.41],last:[-3.48,1.70,-3.41],
    fish:[6.65,.682,6.24],
    soda:[2.63,1.29,.87],cornerSeat:[3.93,.55,1.08],couch:[4.85,.55,1.08],lanternSeat:[5.8,.55,1.08],train:[-1.07,1.68,-6.85],return:[0,1.24,12.28]
  },
  walls,
  aliases:{
    crateTop:'records',display:'records',leftDisplay:'records',crates:'records',stacks:'records',catalogue:'records',
    sleeves:'records',counterLeft:'cornerSeat',counter:'couch',counterRight:'lanternSeat',bridge:'train',carriage:'train'
  },
  bottom: {
    fish:.61,binNight:.8,binSea:.8,binLast:.8,
    night:1.07,shelf:1.07,last:1.07,stacks:.44,catalogue:.4,
    display:.55,leftDisplay:.55,sleeves:.84,counterLeft:.68,counter:.68,counterRight:.68,bridge:2.73,carriage:3.47
  },
  // Photos from before the three stools used the lower centre seat.
  seats:seatX.map(x=>({x,z:.995,yaw:-.035,pitch:-.49})),
  seatHeight:1.43,
  stageY:()=>0,
  bounds:[-6.4,6.4,-6.31,12.03],
  obstacles: [
    ...walls,
    [-6.14,-1.9,.82,1.54],[-3.05,-.78,1.58,.72],[-2.25,-2,.48,3.6],[-4.35,-3.65,4.7,.52],
    [-3.5,.48,1.51,.87],[2.63,.47,1.24,.78],[5,.54,2.94,1.4],
    [-6.27,.44,.9,1.26],[-5.99,4.1,1.06,2.52],[5.98,4.23,1.07,2.4],
    [-5.75,8.93,1.55,2.7],[5.78,9.36,1.55,2.5],
    [-3.86,12.13,5.42,.83],[3.86,12.13,5.42,.83],
  ],
  seat:{x:4.85,z:1.12,yaw:0,pitch:-.30},
  stand:[4.85,2.13],
  landmarks: {
    start:[-4.2,7.4],records:[-4.4,2.35],turntable:[-6.8,-4.95],shelf:[-3.7,-1.3],
    soda:[1.43,3.23],couch:[5.56,.4],fish:[5.5,6.55],train:[0,-5.97],return:[.5,10.7]
  },
  modes:['下北泽夜街']
};
