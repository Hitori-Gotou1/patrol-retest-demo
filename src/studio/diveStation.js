import * as T from 'three';
import { createKit } from './kit.js';
import { dial, enamel, letter, routeMark } from './coastArt.js';
import { jellyfish } from './reefJelly.js';
import { fronds, scatter } from './reefGarden.js';
import { seeded } from './coastSky.js';
import { ease, range } from './diveLayout.js';

const {PI,cos,sin}=Math,tau=PI*2;
const iron='#17223d',cream='#ffe7be',mint='#0f998a',metal='#32607a',brass='#eb9248';
function enamelSign(c,w,h){
  c.fillStyle='#fff1ca';c.fillRect(0,0,w,h);
  c.fillStyle='#106660';c.fillRect(0,h*.7,w,h);
  c.fillStyle='#f9766e';c.fillRect(0,h*.665,w,16);
  letter(c,'海 月 駅',w/2,179,148,'#0a2a43','serif');
  letter(c,'く ら げ    •    K U R A G E',w/2,257,38,'#116153');
  letter(c,'← 海風',166,383,60,cream);
  letter(c,'深海 →',w-166,383,60,cream);
  c.save();c.translate(35,35);c.scale(.135,.135);routeMark(c,1000,1000);c.restore();
}
function destination(c,w,h){
  c.fillStyle='#10263a';c.fillRect(0,0,w,h);
  letter(c,'海 月 行',w/2,h*.762,90,cream,'serif');
}
function pane(c,w,h){
  const g=c.createLinearGradient(0,0,w*.34,h);
  g.addColorStop(0,'#fff6bb');g.addColorStop(.59,'#ffc16c');g.addColorStop(1,'#b94c46');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#713346';c.fillRect(0,h*.81,w,h*.19);
  c.fillStyle='#4d2c43';c.fillRect(0,0,w,12);
  c.lineWidth=6;c.strokeStyle='#6b3c4c';
  for(const k of [.23,.74]){
    const x=w*k;
    c.fillRect(x-3,0,6,h*.18);
    c.beginPath();c.arc(x,h*.245,h*.059,0,tau);c.stroke();
  }
  c.fillStyle='#fffddb52';
  for(const x of [45,64,200]){
    c.beginPath();c.moveTo(x,0);c.lineTo(x+10,0);c.lineTo(x-100,h);c.lineTo(x-110,h);c.fill();
  }
}
function carriage(){
  const k=createKit(),{fixed,mesh,rod,panel,box,lit,glow,turn}=k;
  const gold=lit('#ffc26d'),white=lit('#fff9ca');
  const window=enamel(256,220,pane),light=glow('#ff9044',.54);
  box(0,-.235,0,11.59,.386,2.44,iron);
  box(0,1.43,-1.05,11.87,2.93,.18,cream);
  box(0,2.801,0,11.91,.26,2.51,cream);
  box(0,3.01,0,11.62,.195,2.31,metal);
  box(0,3.129,0,6.62,.16,1.66,iron);
  box(0,2.911,1.291,11.94,.09,.113,iron);
  panel(0,1.562,-.948,3.68,2.246,window);
  box(0,.582,-.699,3.721,.96,.46,'#bf6352');
  box(0,.456,-.36,3.724,.227,.549,'#fc9855');
  box(0,2.614,.57,3.69,.08,.19,white);
  for(const side of [-1,1])rod(side*.836,1.54,-.374,.038,2.418,gold);
  for(const x of [-4.12,4.12]){
    box(x,-.4,0,2.9,.3,1.96,iron);
    for(const j of [-1,1]){
      rod(x+j*.88,-.55,0,.365,1.99,iron).rotation.x=turn;
      rod(x+j*.88,-.55,0,.234,2.14,metal).rotation.x=turn;
    }
  }
  for(const s of [-1,1]){
    const x=3.403*s;
    box(x,1.278,1.189,5.09,2.78,.155,cream);
    box(x,.432,1.276,5.09,1.014,.036,mint);
    box(x,.974,1.297,5.09,.065,.029,gold);
    box(x,2.562,1.297,5.09,.153,.029,mint);
    box(x,.192,1.309,5.09,.036,.019,cream);
    for(let i=0;i<4;i++){
      const a=(1.523+i*1.243)*s;
      box(a,1.785,1.28,1.097,1.193,.077,iron);
      panel(a,1.79,1.323,1.001,1.083,window);
      panel(a,1.79,1.364,2.46,2.63,light);
      box(a,2.069,1.34,1.06,.038,.026,iron);
    }
    box(5.951*s,1.31,0,.105,2.86,2.514,cream);
    box(6.019*s,.424,0,.08,1.043,2.516,mint);
    box(6.026*s,1.01,0,.093,.078,2.525,gold);
    box(6.055*s,1.799,0,.122,1.48,2.396,iron);
    box(6.074*s,.053,0,.168,.179,2.568,iron);
    for(let i=-1;i<=1;i++)panel(6.121*s,1.774,i*.771,.702,1.301,window,s*turn);
    panel(6.138*s,2.489,0,1.39,.391,enamel(480,136,destination),s*turn);
    for(const j of [-1,1]){
      rod(6.079*s,.707,j*.82,.204,.154,iron).rotation.z=turn;
      rod(6.169*s,.707,j*.82,.151,.053,white).rotation.z=turn;
      panel(6.22*s,.707,j*.82,3.051,3.36,glow('#ffe2a3',.97),s*turn);
      box(6.1*s,.286,j*.84,.121,.092,.181,lit('#ff6950'));
    }
    mesh(fixed,new T.CircleGeometry(.366,32),enamel(256,256,routeMark),6.171*s,.639,0).rotation.y=s*turn;
    for(const j of [-1,1])box(2.66*s+j*.52,3.66,0,.113,1.61,.08,iron).rotation.z=j*.83;
    box(2.66*s,4.224,0,.07,.083,2.07,iron);
  }
  k.bake(10);
  const panels=[];
  for(const s of [-1,1]){
    const door=createKit();
    door.box(0,1.287,1.364,.872,2.787,.083,metal);
    door.box(0,1.313,1.421,.786,2.71,.051,cream);
    door.box(0,.424,1.462,.787,.961,.049,mint);
    door.box(0,1.717,1.461,.624,1.284,.049,iron);
    door.panel(0,1.716,1.487,.531,1.168,window);
    door.box(-s*.298,.941,1.532,.054,.255,.064,brass);
    door.bake();fixed.add(door.fixed);panels.push(door.fixed);
  }
  return {car:fixed,slide(value){
    panels[0].position.x=-.436-.847*value;
    panels[1].position.x=.436+.847*value;
  }};
}

export function station(world){
  const depot=new T.Group();
  depot.position.set(0,0,-15.66);
  depot.rotation.y=-.47;
  world.add(depot);
  const k=createKit(),{fixed,mesh,box,rod,lit,glow,panel,cable}=k;
  const warm=lit('#ffe097'),rim=lit('#7af9ef'),shine=glow('#ff9833',.9);
  // Linear yards, with the visitor looking diagonally down the viaduct.
  for(const s of [-1,1]){
    box(0,-.953,s*.716,96,.119,.131,brass);
    box(0,-1.46,s*.946,98,.731,.25,iron);
    box(0,4.26,s*.21,96,.046,.046,iron);
  }
  for(let i=-60;i<=60;i++)box(i*.79,-1.092,0,.306,.146,2.461,metal);
  for(let i=-5;i<=5;i++){
    const x=i*8-1.68;
    box(x,-5.255,0,1.064,7.35,1.29,metal);
    for(const s of [-1,1])box(x+1.313*s,-2.946,.27,.329,3.609,.41,metal).rotation.z=-s*.806;
    rod(x,1.531,-2.193,.117,6.862,metal);
    box(x,4.852,-.608,.22,.216,3.671,iron);
    box(x,4.539,0,.14,.506,.135,cream);
    cable([[x,5.145,-2.193],[x+4,4.722,-2.193],[x+8,5.145,-2.193]],.037,iron);
  }
  box(0,-.47,2.94,18.8,.636,2.91,metal);
  box(0,-.131,2.953,18.902,.139,2.964,'#5a8398');
  box(0,-.069,1.748,18.797,.06,.184,warm);
  box(0,-.222,4.45,18.886,.072,.068,rim);
  for(let j=-8;j<=8;j++){
    box(j*1.09,-.049,2.899,.031,.01,2.71,iron);
    box(j*1.09,-.547,4.399,.39,.168,.086,iron);
    box(j*1.09,-.54,4.45,.274,.101,.046,warm);
    if(j%2===0)box(j*1.09,-2.42,3.727,.64,3.68,.56,metal);
  }
  // A ceramic sign carries the same miniature seascape as the coastal line.
  const x=-2.56;
  for(const s of [-1,1]){
    rod(x+s*1.57,1.31,3.516,.077,2.756,iron);
    rod(x+s*1.57,2.51,3.516,.102,.147,brass);
  }
  box(x,1.627,3.51,3.446,1.421,.15,iron);
  panel(x,1.627,3.59,3.337,1.302,enamel(1120,450,enamelSign));
  box(x,2.408,3.51,3.548,.079,.256,warm);
  for(const a of [-6.71,6.16]){
    rod(a,1.91,3.15,.075,4.06,iron);
    rod(a,.36,3.15,.169,.822,metal);
    rod(a,3.33,3.15,.471,.176,iron).rotation.x=PI/2;
    mesh(fixed,new T.CircleGeometry(.41,40),enamel(512,512,dial),a,3.33,3.25);
    box(a,4.024,3.15,1.8,.095,.424,iron);
    for(const s of [-1,1]){
      rod(a+.699*s,3.654,3.15,.157,.483,warm);
      panel(a+.699*s,3.654,3.405,2.6,2.696,shine);
    }
    for(let i=0;i<4;i++)box(a,.497,2.71+i*.161,1.945,.101,.12,brass);
    for(const s of [-1,1])box(a+s*.716,.192,2.939,.16,.489,.38,iron);
  }
  const stop=lit('#ff453b'),go=lit('#175e60');
  const redAura=glow('#ff4318',.98),greenAura=glow('#3effbf',0);
  rod(3.492,1.147,3.694,.074,2.42,iron);
  for(let i=0;i<6;i++)rod(3.492,.286+i*.242,3.694,.083,.092,brass);
  box(3.492,2.317,3.68,.642,1.347,.431,iron);
  for(let j=0;j<2;j++){
    rod(3.492,2.61-j*.576,3.916,.214,.105,j?go:stop).rotation.x=PI/2;
    panel(3.492,2.61-j*.576,4.011,2.1,2.1,j?greenAura:redAura);
  }
  k.bake(10);depot.add(fixed);
  const {car,slide}=carriage();
  depot.add(car);
  // A small school of moon jellies floats through the opening, then rises
  // past the lamps. Offset the releases to keep the first silhouette clear.
  const passengers=jellyfish(depot,[[0,0,0,.29],[0,0,0,.39],[0,0,0,.5],[0,0,0,.33],[0,0,0,.72]]);
  const rand=seeded(537),shelves=[],tendrils=[];
  for(let i=0;i<63;i++){
    const x=rand()*18-9,y=-.32-rand()*1.36,h=rand()*.74+.26;
    shelves.push([x,y,4.426,h,h*.213,h*.54,i%2?'#ff9a53':'#ad62ba',rand(),rand()*.2]);
    if(i%2===0)tendrils.push([x,y,4.678,h,h*1.49,h,i%3?'#f24a6b':'#ffbf75',rand()]);
  }
  scatter(depot,new T.SphereGeometry(1,10,6),shelves);
  scatter(depot,fronds('coral'),tendrils);
  return t=>{
    depot.visible=t>.128;
    if(!depot.visible)return;
    const green=t>.4&&t<.938;
    greenAura.opacity=green?1:0;redAura.opacity=green?0:1;
    stop.color.set(green?'#5a2735':'#ff453b');go.color.set(green?'#69ffce':'#195456');
    car.visible=t>.406&&t<.986;
    car.position.x=-.016-38*(1-range(t,.405,.623))**2+57*range(t,.8,1)**2;
    slide(ease(range(t,.626,.663))-ease(range(t,.767,.798)));
    passengers.swim(t*14,1);
    passengers.bells.forEach((o,i)=>{
      const v=range(t,.66-i*.006,1),u=range(t,.666-i*.006,.789);
      o.visible=v>0&&t<1;
      const drift=i===4?1.31:[-1.61,3.61,-.29,2.49][i];
      o.position.set(drift*u**1.56,1.021+u*(i===4?.725:1.942+i*.419)+15*v**2+.111*sin(t*61+i),1.13+u*(i===4?6.87:5.21));
      o.rotation.z=.25*sin(t*45+i);
    });
  };
}
