// A small plaza on the STARRY side of the tracks. The gap between the
// storefronts is a walkable lane, with a safety fence before the viaduct.
export const street = {
  items: {
    records: [-3.5,.48,1.54,.88,1.28],
    soda: [2.63,.47,1.24,.78,2.05],
    couch: [5,.54,2.94,1.4,1.33],
    train: [-1.07,-6.85,.76,.44,2.3],
    // The shop displays and the girder are visible under the crosshair
    // from the guide stops. Stop the ray on their actual surfaces.
    display: [-4.35,.04,4.55,.06,1.68],
    sleeves: [-1.75,-2.08,.08,2.86,1.38],
    counter: [5,.08,3.06,.12,1.56],
    bridge: [0,-9.2,10,2.52,.52],
    carriage: [0,-8.27,10,.32,2.05],
    return: [0,12.38,2,.35,3.35],
  },
  labels: {records:'唱片行',soda:'售货机',couch:'荞麦面摊',train:'电车',return:'回排练室'},
  presets: {
    start:['街口',0,11.58,0,.092],
    records:['唱片行',-3.5,4.9,.048,.045],
    soda:['售货机',2.63,2.91,0,-.17],
    couch:['面摊',4.85,4.23,0,-.012],
    train:['铁道口',.21,-2.73,.10,.20],
    return:['STARRY',0,6.95,Math.PI,.088]
  },
  anchors: {records:[-3.5,1.05,.9],soda:[2.63,1.29,.87],couch:[4.85,.97,1.17],
    train:[-1.07,1.68,-6.85],return:[0,1.24,12.28]},
  // Block sight lines through the two shops, including the train marker.
  walls:[[-4.45,-3.5,5.2,7,6.55],[4.45,-3.5,5.2,7,6.55]],
  aliases:{display:'records',sleeves:'records',counter:'couch',bridge:'train',carriage:'train'},
  bottom: {display:.55,sleeves:.84,counter:.68,bridge:2.73,carriage:3.47},seatHeight:1.3,
  stageY:()=>0,
  bounds:[-6.4,6.4,-6.31,12.03],
  obstacles: [
    [-4.45,-3.5,5.2,7],[4.45,-3.5,5.2,7],
    [-3.5,.48,1.51,.87],[2.63,.47,1.24,.78],[5,.54,2.94,1.4],
    [-5.8,.44,1.35,1.26],[-5.99,4.1,1.06,2.52],[5.98,4.23,1.07,2.4],
    [-5.75,8.93,1.55,2.7],[5.78,9.36,1.55,2.5],
    [-3.86,12.13,5.42,.83],[3.86,12.13,5.42,.83],
  ],
  seat:{x:4.85,z:1.12,yaw:0,pitch:-.30},
  stand:[4.85,2.13],
  landmarks: {start:[-4.2,7.4],records:[-4.3,1.5],soda:[1.43,3.23],couch:[5.56,.4],
    train:[0,-5.97],return:[.5,10.7]},
  modes:['下北泽夜街']
};
