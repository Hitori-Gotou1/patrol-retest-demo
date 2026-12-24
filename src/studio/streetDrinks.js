import * as T from 'three';
import { seatX } from './sobaMenu.js';
import { batch } from './kit.js';
import { print } from './prints.js';

export const drinks = [
  {name:'弹珠汽水', label:'ラムネ', color:'#247cd2', accent:'#91f7f9'},
  {name:'柚子汽水', label:'ゆず', color:'#e59021', accent:'#ffeb85'},
  {name:'草莓汽水', label:'苺', color:'#da5582', accent:'#ffc5cf'}
];

// One 256 × 352 label, seen flat in the selector and twice around the can.
export function drawLabel(c, index) {
  const {color, accent, label} = drinks[index];
  const paper='#fffce5';
  function disc(x,y,r,ink) {
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function text(s,y,size,ink) {
    c.font='900 '+size+'px sans-serif';c.fillStyle=ink;c.textAlign='center';c.fillText(s,128,y,156);
  }
  c.fillStyle=color;c.fillRect(0,0,256,352);
  c.fillStyle=paper;c.fillRect(0,18,256,8);c.fillRect(0,324,256,10);
  c.fillStyle=accent;c.fillRect(0,32,256,3);c.fillRect(0,315,256,3);
  for(let i=0;i<24;i++)disc((i*131)%256,42+(i*67)%267,2+i%5,'#ffffff50');
  text('★   F R E S H   ★',77,17,paper);
  c.save();c.translate(0,10);c.transform(1,-.085,0,1,0,0);
  text(label,163,68,'#1b224758');text(label,157,68,'#fff');
  c.restore();

  // A glass marble, a yuzu slice and a strawberry.
  disc(128,239,53,accent);
  if(index===0) {
    disc(128,239,43,color);disc(138,250,26,accent);
    disc(111,221,12,paper);disc(131,213,4,paper);
    disc(74,273,11,accent);disc(186,203,8,paper);
  }else if(index===1) {
    disc(128,239,43,paper);disc(128,239,37,'#f8af25');
    c.save();c.translate(128,239);
    for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillRect(-2,0,4,40);}
    c.restore();
    c.fillStyle='#5d942e';c.beginPath();c.ellipse(166,198,23,10,-.5,0,Math.PI*2);c.fill();
  }else {
    c.beginPath();c.moveTo(128,280);c.bezierCurveTo(39,187,217,187,128,280);
    c.fillStyle='#e33158';c.fill();
    for(const x of [107,128,149])disc(x,230,3,paper);
    for(const x of [118,138])disc(x,248,3,paper);
    for(const angle of [-1,0,1]){
      c.save();c.translate(128,214);c.rotate(angle);
      c.fillStyle='#457b44';c.beginPath();c.ellipse(0,-11,7,15,0,0,Math.PI*2);c.fill();c.restore();
    }
  }
  const gloss=c.createLinearGradient(0,0,256,0);
  for(const [t,ink] of [[0,'#160b4855'],[.21,'#ffffff12'],[.25,'#ffffff5f'],[.35,'#fff0'],
    [.66,'#fff0'],[.84,'#2018465f'],[.93,'#ffffff25'],[1,'#160b4855']])gloss.addColorStop(t,ink);
  c.fillStyle=gloss;c.fillRect(0,0,256,352);
}

export function buildDrink(kit,scene) {
  const can = new T.Group();
  const map = print(512*drinks.length,352,c=>{
    drinks.forEach((_,i)=>{
      for(let n=0;n<2;n++){drawLabel(c,i);c.translate(256,0);}
    });
  });
  map.repeat.x=1/drinks.length;
  const {mesh,rod,lit,turn}=kit;
  const silver=lit('#f6ebcf'), steel=lit('#a8a7b7');
  mesh(can,new T.CylinderGeometry(.047,.047,.17,32,1,true),
    new T.MeshBasicMaterial({map}),0,.09,0).rotation.y=-turn-.28;
  rod(0,.09,0,.044,.18,steel,can);
  for(const y of [.004,.18]){
    mesh(can,new T.TorusGeometry(.041,.003,6,24),silver,0,y,0).rotation.x=turn;
  }
  rod(0,.181,-.02,.014,.002,'#352536',can).scale.z=.66;
  rod(0,.182,.009,.011,.003,silver,can).scale.z=1.42;
  rod(0,.184,.014,.006,.001,steel,can);
  // Batch in local space. Swapping labels then needs only a UV offset.
  batch(can);

  can.visible=false;
  scene.add(can);
  return {
    set(index,seat) {
      can.position.set(seatX[seat]+.257,.932,.217);
      can.visible=!!drinks[index];
      if(can.visible)map.offset.x=index/drinks.length;
    }
  };
}
