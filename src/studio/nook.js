import * as T from 'three';
import { batch } from './kit.js';
import { print } from './prints.js';
import { fusuma, keepsakes, slideArt } from './skyPrints.js';

// Local x goes along the rail to the right. The bed is in front of +z.
function frame(parent){
  const g=new T.Group();
  g.position.set(1.84,0,-.32);
  g.rotation.y=-Math.PI/2;
  parent.add(g);
  return g;
}

export function buildNook(kit,scene){
  const fixed=frame(kit.fixed),sliding=new T.Group();
  const box=(x,y,z,w,h,d,m,parent=fixed)=>kit.box(x,y,z,w,h,d,m,0,parent);
  const panel=(x,y,z,w,h,m,parent=fixed)=>kit.panel(x,y,z,w,h,m,0,0,parent);
  const rod=(x,y,z,r,h,m,parent=fixed)=>kit.rod(x,y,z,r,h,m,parent);
  const circle=(x,y,z,r,d,m,parent)=>rod(x,y,z,r,d,m,parent).rotation.x=kit.turn;
  function oval(x,y,z,w,h,d,m){
    const ball=kit.mesh(fixed,new T.SphereGeometry(1,24,16),m,x,y,z);
    ball.scale.set(w,h,d);
    return ball;
  }
  const wood='#a7614b',walnut='#693443',maple='#d78862',ink='#251b32',milk='#fff2d6';
  const warm=kit.lit('#ffda87'),copper='#d49552',blue='#46918d',berry='#bc4569';
  const bulb=kit.lit('#fff6ba'),bloom=kit.glow('#ffad46',.54);
  const silk=new T.MeshLambertMaterial({map:print(1536,1024,fusuma)});
  box(0,1.225,-.991,2.53,2.45,.06,walnut);
  for(const x of [-1.25,1.25]){
    box(x,1.26,-.514,.09,2.52,1.062,maple);
    box(x,1.26,.018,.078,2.52,.034,wood);
    box(x-.027,1.26,.038,.009,2.52,.009,copper);
  }
  for(const y of [.075,1.85,2.485]){
    box(0,y,-.516,2.59,.095,1.083,maple);
    box(0,y,.043,2.59,.053,.056,wood);
    box(0,y+.014,.073,2.59,.009,.008,copper);
  }
  for(const sign of [-1,1]){
    const x=.61*sign;
    const parent=sign<0?sliding:fixed,z=sign<0?.025:-.062;
    box(x,.971,z,1.22,1.687,.051,wood,parent);
    const door=panel(x,.97,z+.027,1.155,1.579,silk,parent);
    const uv=door.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(sign<0?0:.5)+.5*uv.getX(i));
    for(const edge of [-.589,.589]){
      box(x+edge,.97,z+.027,.044,1.687,.058,wood,parent);
      box(x+edge*.938,.97,z+.036,.01,1.6,.008,copper,parent);
    }
    for(const h of [.16,1.778])box(x,h,z+.027,1.21,.054,.051,wood,parent);
    const handle=x-sign*.47;
    circle(handle,1.074,z+.035,.07,.02,copper,parent);
    circle(handle,1.074,z+.047,.054,.009,ink,parent);
    circle(handle,1.074,z+.052,.04,.008,walnut,parent);
    box(x,2.18,-.076,1.18,.497,.035,'#ffe1bf');
    for(const y of [1.978,2.38])box(x,y,-.051,1.074,.01,.009,copper);
    circle(handle,2.18,-.048,.041,.028,wood);
    circle(handle,2.18,-.028,.024,.014,ink);
  }
  // Two contact prints are a preview of the glass slides on the bookshelf.
  for(const [i,x] of [[0,-.845],[1,-.557]]){
    const sleeve=new T.Group();
    sleeve.position.set(x,1.46+i*.041,.069);sleeve.rotation.z=i?.12:-.152;
    box(0,0,0,.278,.256,.008,milk,sleeve);
    const art=new T.MeshBasicMaterial({map:print(384,230,(c,w,h)=>slideArt(c,w,h,i))});
    panel(0,.014,.006,.256,.187,art,sleeve);
    box(.018,.123,.01,.119,.044,.006,i?blue:'#fead65',sleeve).rotation.z=.07;
    sliding.add(sleeve);
  }
  const card=new T.MeshLambertMaterial({map:print(400,478,keepsakes)});
  panel(.768,1.382,-.022,.428,.512,card).rotation.z=-.086;
  box(.726,1.645,-.01,.17,.062,.014,'#ffc686').rotation.z=.12;
  // The inside face also needs a surface at close range.
  box(-.61,.97,-.005,1.156,1.573,.014,'#813e48',sliding);
  for(let j=0;j<10;j++)box(-1.144+.12*j,.97,-.016,.016,1.56,.015,walnut,sliding);
  batch(sliding);
  frame(scene).add(sliding);

  // Padded back, cedar shelf, cue card and a little row of labelled tapes.
  const felt=new T.MeshLambertMaterial({map:print(512,512,(c,w,h)=>{
    c.fillStyle='#55334b';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64;
      c.fillStyle='#301c3a';c.fillRect(x,y,62,64);
      c.fillStyle='#88435b';c.fillRect(x,y,61,5);
      c.fillStyle='#69405b';c.fillRect(x,y+6,54,49);
      c.fillStyle='#a06069';c.fillRect(x+27,y+27,4,4);
    }
  })});
  panel(-.61,.984,-.955,1.192,1.694,felt);
  const rec=new T.MeshBasicMaterial({map:print(604,236,(c,w,h)=>{
    c.fillStyle='#331a35';c.fillRect(0,0,w,h);
    c.fillStyle='#ff6992';c.beginPath();c.arc(103,78,38,0,Math.PI*2);c.fill();
    c.fillStyle='#fff2b8';c.font='bold 124px monospace';c.fillText('REC',197,123);
    c.font='bold 50px serif';c.fillText('ひとりの練習室',111,204);
  })});
  box(-.656,1.255,-.91,.644,.276,.049,copper);
  panel(-.656,1.255,-.88,.624,.25,rec);
  box(-.385,.978,-.827,.72,.036,.24,wood);
  box(-.385,.98,-.703,.73,.015,.01,copper);
  for(let i=0;i<6;i++){
    const x=-.324+i*.049;
    box(x,1.091,-.807,.043,.187,.148,[berry,blue,milk,copper][i%4]);
    box(x,1.124,-.728,.03,.045,.008,ink);
  }
  for(const x of [-.912,-.569,-.222])box(x,.128,-.456,.32,.014,.921,'#874053');
  const pillow=oval(-.841,.579,-.743,.325,.423,.159,'#ffb890');
  pillow.rotation.x=-.25;
  oval(-.849,.569,-.591,.026,.026,.018,berry);
  for(const [y,r,tone] of [[.192,.348,berry],[.232,.351,'#ffb3a1'],[.245,.349,'#eb7190']]){
    oval(-.789,y,-.444,r,.094,r*.872,tone);
  }
  for(const x of [-.938,-.686])oval(x,.335,-.357,.016,.006,.016,berry);
  // Little combo amp with woven grille, pilot lamp and corner protectors.
  box(-.263,.4,-.557,.396,.516,.372,ink);
  box(-.263,.369,-.365,.358,.359,.014,copper);
  const grille=new T.MeshLambertMaterial({map:print(256,256,c=>{
    c.fillStyle='#3a2b43';c.fillRect(0,0,256,256);
    for(let i=0;i<256;i+=5){
      c.fillStyle='#e8b28195';c.fillRect(i,0,1.5,256);
      c.fillStyle='#b18b7c99';c.fillRect(0,i,256,2);
    }
    c.fillStyle='#ffdd97';c.font='italic bold 42px serif';c.fillText('Hitori',66,82);
  })});
  panel(-.263,.369,-.354,.335,.333,grille);
  box(-.263,.604,-.36,.36,.068,.012,wood);
  for(let i=0;i<4;i++)circle(-.394+i*.067,.605,-.341,.02,.024,milk);
  circle(-.125,.606,-.351,.01,.016,kit.lit('#ff6086'));
  for(const x of [-.44,-.086])for(const y of [.169,.64])box(x,y,-.359,.047,.06,.027,ink);
  // A desk mike near the lip of the opening remains visible from the seat.
  rod(-.514,.153,-.16,.097,.034,ink);
  rod(-.514,.505,-.16,.012,.69,copper);
  rod(-.514,.852,-.16,.061,.15,blue);
  oval(-.514,.942,-.16,.061,.071,.061,ink);
  for(let i=0;i<5;i++)rod(-.514,.91+i*.017,-.16,.066-i*i*.001,.007,'#af9898');
  rod(-.514,.797,-.16,.063,.019,copper);
  for(let i=0;i<9;i++){
    const x=-1.145+.132*i,y=1.769-.195*Math.sin(i*Math.PI/8);
    if(i<8){
      const dy=.195*(Math.sin(i*Math.PI/8)-Math.sin((i+1)*Math.PI/8));
      box(x+.066,y+dy/2,-.136,Math.hypot(.132,dy),.009,.008,ink).rotation.z=Math.atan2(dy,.132);
    }
    rod(x,y-.029,-.136,.015,.051,walnut);
    oval(x,y-.065,-.136,.029,.035,.029,bulb);
    for(const side of [-1,1]){
      const glow=panel(x,y-.063,-.136+side*.04,.39,.39,bloom);
      if(side<0)glow.rotation.y=Math.PI;
    }
  }
  // Hang a brass star on a real thread inside the opening.
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.032:.069;
    star.lineTo(r*Math.sin(a),r*Math.cos(a));
  }
  star.closePath();
  kit.mesh(fixed,new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.003,bevelThickness:.003,bevelSegments:1}),
    warm,-.973,1.328,-.102);
  rod(-.973,1.564,-.095,.003,.466,copper);
  for(let i=0;i<3;i++)oval(-.973,1.42+i*.061,-.095,.016,.016,.016,i===1?blue:berry);
  return sliding;
}
