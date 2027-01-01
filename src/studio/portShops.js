import * as T from 'three';
import { createKit } from './kit.js';
import { enamel,letter } from './coastArt.js';
import { gold, cream, navy, teal, brick, wood } from './portTown.js';
import { sets } from './portLayout.js';

const {cos,sin,PI}=Math;
const tau=PI*2;
function plaque(name,sub,paint){
  return enamel(768,192,(c,w,h)=>{
    c.fillStyle=paint;c.fillRect(0,0,w,h);
    c.strokeStyle='#ffe09d';c.lineWidth=5;
    c.beginPath();c.roundRect(12,12,w-24,h-24,33);c.stroke();
    letter(c,name,384,110,83,'#ffefc4','serif');
    letter(c,sub,384,157,26,'#ffe58e','monospace');
    for(const x of [81,687])letter(c,'✦',x,112,54,'#ffe587');
  });
}
function poster(j){
  const colors=[navy,'#a63754','#ef9275'];
  return enamel(256,328,(c,w,h)=>{
    c.fillStyle=colors[j];c.fillRect(0,0,w,h);
    c.fillStyle='#ffdc93';c.beginPath();c.arc(144,112,66,0,tau);c.fill();
    for(let i=0;i<7;i++){
      const y=127+54*sin(i+j*2.91);
      c.fillStyle=i%2?teal:'#26315a';c.fillRect(i*39,y,45,212);
      for(let n=0;n<5;n++){
        c.fillStyle=cream;c.fillRect(i*39+5,y+n*24+11,19,10);
      }
    }
    if(j===0){
      c.save();c.translate(101,91);c.rotate(-.193);
      c.fillStyle=navy;c.fillRect(-125,0,322,5);
      for(let i=-2;i<3;i++){
        c.fillStyle=navy;c.fillRect(i*59,-33,56,32);
        c.fillStyle=cream;
        for(let n=0;n<3;n++)c.fillRect(i*59+4+n*17,-27,13,14);
      }
      c.restore();
    }else if(j===1){
      c.strokeStyle=navy;c.lineWidth=4;
      c.beginPath();c.moveTo(0,54);c.quadraticCurveTo(137,141,274,63);c.stroke();
      c.fillStyle=navy;c.fillRect(72,53,9,164);c.fillRect(53,69,45,7);
    }else{
      for(let i=0;i<11;i++){
        c.fillStyle=i%2?'#fd8eb5':'#ffd5cb';c.beginPath();c.arc(i*25,145+35*sin(i*2.88),38,0,tau);c.fill();
        c.fillRect(i*25-16,162,33,123);
      }
      c.fillStyle='#a83243';c.fillRect(55,132,143,15);c.fillRect(65,166,122,8);
      for(const x of [78,159])c.fillRect(x,134,14,134);
    }
    c.fillStyle=cream;c.fillRect(0,261,w,67);
    letter(c,sets[j],128,306,37,navy,'serif');
    letter(c,'✦',75,71,45,'#fff');
  });
}

function booth(k,lamp){
  const {box,rod,mesh,fixed,panel}=k;
  const x=.79;
  box(x,.6,1.3,1.412,1.199,.839,wood);
  box(x,.61,1.729,1.234,1.02,.066,teal);
  for(const y of [.121,1.092])box(x,y,1.322,1.49,.105,.954,gold);
  for(let i=0;i<15;i++)box(x+(i-7)*.071,.43,1.772,.048,.45,.029,navy);
  for(const [r,d,c] of [[.706,1.31,wood],[.641,1.501,gold],[.607,1.539,teal],[.517,1.551,navy]]){
    rod(x,1.429,d,r,.289,c).rotation.x=PI/2;
  }
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    mesh(fixed,new T.SphereGeometry(.031,8,5),lamp,x+.563*cos(a),1.429+.563*sin(a),1.699);
  }
  for(let i=0;i<3;i++){
    const px=x+(i-1)*.319;
    panel(px,1.466,1.715,.283,.392,poster(i));
    box(px,1.466,1.7,.297,.431,.018,gold);
  }
  const names=sets.map((name,j)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(1.052,.267),plaque(name,'S C E N E   0'+(j+1),[navy,'#a63754',teal][j]));
    plane.position.set(x,.798,1.797);
    return plane;
  });
  const needle=new T.Group();
  mesh(needle,new T.ConeGeometry(.044,.091,8),lamp,0,0,0);
  return {names,needle};
}

function camera(k){
  const {box,mesh,fixed,rod,panel}=k;
  const x=1.34;
  for(const i of [0,1,2]){
    const leg=box(x,.564,1.44,.074,1.204,.071,wood);
    const a=i*tau/3;
    leg.rotation.set(0,a,.384,'YXZ');
    leg.position.x+=.217*cos(a);leg.position.z-=.217*sin(a);
  }
  rod(x,1.134,1.44,.307,.071,gold);
  box(x,1.436,1.289,.934,.561,.41,wood);
  box(x,1.436,1.481,.851,.499,.061,navy);
  for(const s of [-1,1]){
    for(const v of [-1,1])box(x+s*.412,1.436+v*.217,1.532,.083,.078,.081,gold);
    box(x+s*.451,1.441,1.233,.044,.63,.648,gold);
  }
  box(x,1.803,1.295,.328,.197,.199,navy);
  box(x,1.801,1.402,.229,.117,.034,'#96dde9');
  for(let j=0;j<7;j++)box(x,1.44,1.539+j*.054,.553-.017*j,.498-.014*j,.05,j%2?'#7d273a':navy);
  for(const [r,d,c] of [[.239,1.911,gold],[.212,1.963,navy],[.196,2.019,gold],[.153,2.069,navy],[.129,2.088,teal]]){
    rod(x,1.44,d,r,.081,c).rotation.x=PI/2;
  }
  mesh(fixed,new T.SphereGeometry(.054,12,7),k.lit('#c3f6ff'),x-.031,1.482,2.122);
  box(x+.279,1.781,1.366,.11,.056,.116,brick);
  box(x,.785,1.713,.892,.25,.048,wood);
  panel(x,.785,1.748,.862,.213,plaque('取 景','P H O T O',navy));
}

function shop(scene,windows,s){
  const k=createKit(),{box,rod,mesh,fixed,panel}=k;
  const glass=enamel(128,160,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#b57972');g.addColorStop(.54,'#fff4c2');g.addColorStop(1,'#ffaa86');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#5d2738a8';
    for(let i=0;i<24;i++)c.fillRect(6*i,132+13*sin(i*i),5,40);
    c.fillStyle='#fff2da';c.beginPath();c.ellipse(65,32,23,10,0,0,Math.PI*2);c.fill();
  });
  glass.color=windows.color;
  const photo=s>0,tint=photo?brick:teal;
  const label=photo?plaque('照 相 館','P H O T O   /   1 1',navy):plaque('换 景 铺','S C E N E   /   0 3',teal);
  box(0,2.754,-2.04,12.356,5.518,4.09,photo?'#e79359':'#f8cb85');
  for(let i=-3;i<=3;i++){
    const x=i*1.684;
    for(let j=0;j<2;j++){
      const y=j?4.146:1.497;
      box(x,y,.047,1.512,1.946,.092,wood);
      box(x,y,.093,1.35,1.78,.061,glass);
      for(const a of [-1,0,1])box(x+.339*a,y,.148,.067,1.783,.064,navy);
      for(const a of [-1,1])box(x,y+.399*a,.15,1.39,.072,.077,navy);
      box(x,y-.987,.161,1.663,.113,.355,cream);
      if(j===0&&i%2===0){
        box(x,y,.214,.848,1.046,.091,navy);
        panel(x,y,.264,.733,.933,poster((i+3)%3));
      }
    }
  }
  for(let j=-2;j<=2;j++)box(j*2.654,1.334,.297,.147,2.686,.253,wood);
  for(const y of [.276,2.681,5.45])box(0,y,.203,12.651,.198,.613,wood);
  box(0,5.746,-.209,12.861,.231,2.135,teal).rotation.x=.273;
  for(let i=0;i<35;i++){
    const a=(i-17)*.353,c=i%2?cream:tint;
    box(a,2.889,.732,.353,.071,1.501,c).rotation.x=.392;
    mesh(fixed,new T.CylinderGeometry(.173,.173,.059,12),c,a,2.588,1.406).rotation.x=PI/2;
  }
  const x=photo?1.34:.79;
  box(x,3.35,1.273,3.693,.966,.237,wood);
  panel(x,3.35,1.401,3.56,.868,label);
  for(const a of [-1,1]){
    const u=x+1.54*a;
    rod(u,2.254,1.326,.024,.82,navy);
    mesh(fixed,new T.SphereGeometry(.216,16,12),windows,u,1.859,1.326).scale.y=1.307;
    for(const v of [-1,1])rod(u,1.859+.236*v,1.326,.14,.073,tint);
  }
  const sign=photo?camera(k):booth(k,k.lit('#fff59e'));
  k.shadow(x,.008,1.469,2.644,2.124);
  k.bake(18);
  if(sign)fixed.add(...sign.names,sign.needle);
  fixed.position.x=6.76*s;fixed.rotation.y=-s*PI/2;
  scene.add(fixed);
  return sign;
}

export function shops(scene,windows){
  shop(scene,windows,1);
  const {names,needle}=shop(scene,windows,-1);
  return id=>{
    names.forEach((name,i)=>{name.visible=i===id;});
    needle.position.set(.79+(id-1)*.319,1.18,1.75);
  };
}
