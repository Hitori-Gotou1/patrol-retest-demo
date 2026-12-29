import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batch,createKit } from './kit.js';
import { print } from './prints.js';
import { spot,toys } from './catcher.js';
import { sign,faceplate,nightSky,glazing } from './catcherArt.js';
import { sewToy } from './plush.js';

const pop='#ea3459',wine='#932240',peach='#ff8291',cream='#ffe5b9';
const aqua='#51cdc8',jade='#077791',gold='#f39c26',ink='#311933';
const pi=Math.PI;

function starShape(radius){
  const shape=new T.Shape();
  for(let j=0;j<10;j++){
    const a=pi*j/5,r=j%2?radius*.51:radius;
    shape[j?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:4,bevelSize:2,bevelThickness:2,bevelSegments:1});
}

export function modelKit(){
  const kit=createKit();
  const {mesh,fixed,lit}=kit;
  function orb(x,y,z,r,m){
    return mesh(fixed,new T.SphereGeometry(r,12,9),m,x,y,z);
  }
  function rounded(x,y,z,w,h,d,m,r){
    return mesh(fixed,new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z);
  }
  function star(x,y,z,r,m){
    return mesh(fixed,starShape(r),m,x,y,z);
  }
  function finish(){
    const colors=new Set();
    fixed.traverse(o=>{
      if(o.material?.isMeshLambertMaterial&&!o.material.map)colors.add(o.material);
    });
    batch(fixed,colors,Infinity);
    return fixed;
  }
  return {...kit,finish,rounded,orb,star,bulb:lit('#fff4b9'),neon:lit('#92fffd')};
}

function cabinet(){
  const {panel,lit,glow,box,rounded,rod,orb,star,finish,bulb,neon,turn,up}=modelKit();
  const veneer=(w,h,draw)=>new T.MeshBasicMaterial({map:print(w,h,draw)});
  const glass=new T.MeshBasicMaterial({map:print(720,540,glazing),transparent:true,depthWrite:false});
  const amber=glow('#ff923e',.7),cyan=glow('#47e1ff',.6);
  // Lower plinth, enamel fascia, token slot and a pair of front controls.
  for(const x of [-432,432])for(const z of [-214,214])rod(x,19,z,40,38,wine);
  rounded(0,118,0,1054,190,569,pop,31);
  rounded(0,48,0,1067,26,579,wine,12);
  rounded(0,65,0,1064,12,579,cream,5);
  rounded(0,122,283,731,109,24,gold,12);
  panel(0,122,298,716,96,veneer(896,123,faceplate));
  for(const x of [-442,442]){
    rounded(x,119,289,103,108,16,wine,7);
    rounded(x,119,296,94,100,14,cream,6);
    if(x<0){
      for(let k=-2;k<=2;k++)rounded(x,119+k*15,304,64,8,4,wine,3);
    }else{
      rounded(x,136,304,62,17,8,ink,4);
      rounded(x,99,305,43,19,9,pop,4);
    }
  }
  rounded(0,190,30,1090,52,675,wine,20);
  rounded(0,208,30,1092,36,677,cream,15);
  rounded(0,219,30,1084,22,665,pop,10);
  box(0,235,2,976,14,502,aqua);
  box(0,323,-129,976,184,245,jade);
  box(0,407,-129,968,16,243,aqua);
  box(0,398,-2,939,6,10,neon);
  for(const [x,m] of [[237,lit('#ffe274')], [353,peach]]){
    rod(x,236,294,51,18,wine);
    rod(x,247,294,46,12,cream);
    rod(x,260,294,39,20,m);
  }
  rod(-164,235,289,61,17,ink);
  rod(-164,249,289,40,20,wine);
  rod(-164,266,289,12,41,cream);
  orb(-164,298,289,32,peach);
  orb(-175,312,312,8,bulb);
  for(let k=-1;k<=1;k++)star(k*52+28,239,300,k===0?22:13,cream).rotation.x=up;
  // Deep shelves, footlights, gilded glass channels, a screen-printed night sky.
  panel(0,671,-267,990,815,veneer(1024,896,nightSky));
  for(let j=0;j<6;j++){
    const {x,y,z}=spot(j);
    const base=y-18;
    rod(x,base,z,120,13,ink);
    rod(x,base+8,z,116,9,cream);
    rod(x,base+14,z,111,7,j%2?peach:aqua);
    for(let k=0;k<5;k++){
      const a=pi*(k-2)/7;
      orb(x+115*Math.sin(a),base+7,z+114*Math.cos(a),4.5,bulb);
    }
  }
  for(const s of [-1,1]){
    for(const z of [-259,258]){
      const x=s*500;
      rounded(x,625,z,55,836,51,pop,14);
      rounded(x-s*24,625,z+4,14,836,49,cream,5);
      rounded(x-s*34,624,z+2,8,830,10,z<0?neon:bulb,3);
      for(const y of [259,988])rounded(x,y,z,70,66,65,gold,9);
      if(z>0)for(let i=0;i<13;i++){
        const y=319+i*51;
        orb(x,y,283,8,i%2?bulb:neon);
        panel(x,y,298,75,75,i%2?amber:cyan);
      }
    }
    panel(503*s,620,0,493,792,glass,turn*s);
    for(let k=0;k<3;k++)box(491*s,609,-90+k*90,14,784,5,cream);
    box(491*s,623,0,28,791,537,new T.MeshBasicMaterial({color:'#7ee8fc',transparent:true,opacity:.07,depthWrite:false}));
    for(let j=0;j<4;j++){
      const x=s*(97+96*j),y=900-(3*j+1)%5*41;
      rod(x,(y+1050)/2,-235,2,1050-y,gold);
      star(x,y,-235,25+(j%2)*10,j%2?neon:bulb);
      panel(x,y,-224,156,156,j%2?cyan:amber);
    }
  }
  panel(0,630,264,952,764,glass);
  rounded(0,1018,0,1078,54,586,wine,16);
  box(0,988,12,998,8,471,bulb);
  rounded(0,1115,0,1093,182,605,pop,39);
  rounded(0,1116,298,1042,181,31,cream,14);
  panel(0,1116,315,1028,165,veneer(1500,240,sign));
  for(const y of [1027,1208]){
    rounded(0,y,0,1102,24,614,gold,10);
    box(0,y,308,1060,8,5,bulb);
  }
  for(let j=-10;j<=10;j++){
    orb(j*50,982,276,10,bulb);
    panel(j*50,982,293,100,90,amber);
  }
  for(const x of [-433,433])box(x,976,0,21,18,449,ink);
  return finish();
}

function gripper(){
  const {rod,orb,box,finish,bulb,neon}=modelKit();
  rod(0,32,0,57,59,wine);
  rod(0,34,0,60,41,pop);
  rod(0,67,0,41,11,ink);
  rod(0,59,0,61,7,cream);
  rod(0,10,0,60,9,neon);
  for(let k=0;k<12;k++)orb(60*Math.sin(pi*k/6),35,60*Math.cos(pi*k/6),6,bulb);
  box(0,5,0,114,10,30,ink);
  const head=finish();
  const finger=modelKit();
  function beam(x,y,u,v,w,color,z=0){
    const ang=Math.atan2(u-x,y-v);
    finger.rounded((x+u)/2,(y+v)/2,z,w,Math.hypot(u-x,v-y)+9,w,color,5).rotation.z=ang;
  }
  for(const [w,m,z] of [[22,ink,0],[15,cream,5]]){
    beam(0,0,67,-47,w,m,z);beam(67,-47,67,-128,w,m,z);beam(67,-128,38,-158,w,m,z);
  }
  for(const [x,y] of [[0,0],[67,-47],[67,-128]]){
    finger.orb(x,y,0,15,gold);finger.orb(x,y,10,9,ink);
  }
  finger.orb(38,-158,0,13,pop);
  const right=finger.finish(),left=right.clone();
  left.scale.x=-1;head.add(left,right);
  const hoist=modelKit();
  hoist.box(0,0,0,897,14,22,ink);
  hoist.box(0,2,11,867,6,5,cream);
  const rail=hoist.finish();
  const string=new T.Mesh(new T.CylinderGeometry(7,7,1,10),new T.MeshLambertMaterial({color:ink}));
  const trolley=new T.Group();trolley.add(head,rail,string);
  function set({x,z,hook,grip}){
    trolley.position.z=z;
    rail.position.y=969;
    head.position.set(x,hook,0);
    string.scale.y=970-hook;
    string.position.set(x,(970+hook)/2,0);
    for(const s of [-1,1]){
      const jaw=s===1?right:left;
      jaw.position.x=s*42;
      jaw.rotation.z=s*(.245-.468*grip);
    }
  }
  return {trolley,set};
}

export function buildMachine(){
  const root=new T.Group();
  const {trolley,set}=gripper();
  const dolls=toys.map((_,i)=>sewToy(i));
  const ring=new T.Mesh(new T.TorusGeometry(125,9,8,52),new T.MeshBasicMaterial({color:'#fff576'}));
  ring.rotation.x=pi/2;
  const pick=modelKit();
  for(const s of [-1,1]){
    const tip=pick.mesh(pick.fixed,new T.ConeGeometry(19,27,4),pick.bulb,s*130,0,0);
    tip.rotation.z=s*pi/2;
    pick.panel(s*130,0,10,89,89,pick.glow('#ffb514',.82));
  }
  const cursor=pick.finish();
  const feet=modelKit();
  const shadow=feet.glow('#ffffff',.55);
  shadow.blending=T.NormalBlending;shadow.color.set('#371538');
  for(let i=0;i<6;i++){
    const {x,y,z}=spot(i);
    feet.panel(x,y+1,z,230,183,shadow,0,-pi/2);
  }
  root.add(cabinet(),trolley,ring,cursor,feet.finish(),...dolls);
  function pose({selected,pose:p,view}){
    const {x,y,z}=spot(selected);
    ring.visible=cursor.visible=view==='pick';
    ring.position.set(x,y+3,z);
    cursor.position.set(x,y+99,z+59);
    set(p);
    dolls.forEach((d,i)=>{
      const pos=spot(i),held=i===selected&&view==='catch';
      d.position.set(held?p.x:pos.x,held?p.bottom:pos.y,pos.z);
      d.rotation.set(0,0,0);
      if(held){
        d.position.z=p.z;
        d.rotation.z=p.swing;d.rotation.x=p.tilt;
        d.position.x+=Math.sin(p.swing)*toys[i].height;
      }
    });
  }
  return {root,dolls,pose};
}
