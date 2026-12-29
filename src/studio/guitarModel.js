import * as T from 'three';
import { batch } from './kit.js';
import { print } from './prints.js';
import { paintTop,etch,wood,chrome,steel } from './lacquer.js';
import { finishes,parts,stringColors } from './guitarSpec.js';

const pi=Math.PI;
// Measurements in mm. Keep the silhouette of the black single-cut by
// the curtain. A separate group for each string lets it flex at both ends.
const tail=185, nut=976;
const lip=new T.Shape();
lip.moveTo(-20,464).bezierCurveTo(-105,490,-189,407,-137,311)
  .bezierCurveTo(-102,247,-198,227,-196,135)
  .bezierCurveTo(-190,-39,161,-48,190,118)
  .bezierCurveTo(210,218,123,243,144,306)
  .bezierCurveTo(181,403,132,443,111,429)
  .bezierCurveTo(111,372,39,369,28,442).closePath();
function polygon(coords){return new T.Shape(coords.map(p=>new T.Vector2(...p)));}
function slab(path,depth,bevel=0){
  return new T.ExtrudeGeometry(path,{depth,curveSegments:21,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});
}
function lacquered(geometry,x0,y0,w,h,curved=false){
  const {position,uv,normal}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i);
    uv.setXY(i,(x-x0)/w,(y-y0)/h);
    if(curved&&normal.getZ(i)>.99){
      const n=new T.Vector3(x*.002,(y-220)*.0018,1).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
  }
  return geometry;
}
function stringX(index,y){return (index-2.5)*T.MathUtils.lerp(10.35,7.65,(y-tail)/(nut-tail));}
export const spacing=stringX(3,268)*2;

export function guitarModel(){
  const root=new T.Group(),body=new T.Group(),guard=new T.Group();
  const map=print(800,960,c=>paintTop(c,0)), stamp=print(512,512,c=>etch(c,0));
  const top=new T.MeshPhongMaterial({map,specular:0x484253,shininess:124});
  const grain=new T.MeshLambertMaterial({map:print(256,1024,wood)});
  const dark=new T.MeshLambertMaterial({color:'#150c1c'});
  const binding=new T.MeshLambertMaterial({color:'#fff3ca'});
  const side=new T.MeshPhongMaterial({shininess:17,specular:0x67494c});
  const plastic=new T.MeshPhongMaterial({specular:0x74665f,shininess:25});
  const matcap=print(256,256,chrome);
  const polished=new T.MeshMatcapMaterial({matcap});
  const alloy=new T.MeshMatcapMaterial({matcap,color:0xffc867});
  const ebony=new T.MeshMatcapMaterial({matcap,color:0x433944});
  const pearl=new T.MeshBasicMaterial({color:0xffefcd});
  const cyl=new T.CylinderGeometry(1,1,1,28),box=new T.BoxGeometry();
  function mesh(shape,mat,x=0,y=0,z=0,group=body){
    const obj=new T.Mesh(shape,mat);
    obj.position.set(x,y,z);
    group.add(obj);
    return obj;
  }
  function block(x,y,z,w,h,d,mat,group){
    const obj=mesh(box,mat,x,y,z,group);
    obj.scale.set(w,h,d);return obj;
  }
  function circle(x,y,z,r,d,mat,group){
    const obj=mesh(cyl,mat,x,y,z,group);
    obj.scale.set(r,d,r);obj.rotation.x=pi/2;return obj;
  }
  function loop(x,y,z,r,t,mat){
    mesh(new T.TorusGeometry(r,t,7,52),mat,x,y,z);
  }
  function screw(x,y,z,group){
    circle(x,y,z,2.45,1.35,polished,group);
    block(x,y,z+.73,3.7,.56,.38,ebony,group).rotation.z=Math.sin(x+y);
  }
  function wire(ax,ay,az,bx,by,bz,r){
    const v=new T.Vector3(bx-ax,by-ay,bz-az);
    const post=mesh(cyl,polished,(ax+bx)/2,(ay+by)/2,(az+bz)/2);
    post.scale.set(r,v.length(),r);post.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  }

  for(const [mat,z,d,b] of [[binding,-36,6,2],[dark,-29,1,2],[side,-26,48,3],[binding,24,7,2],[dark,31,1,1],[binding,32,2,1]]){
    mesh(slab(lip,d,b),mat,0,0,z);
  }
  mesh(lacquered(new T.ShapeGeometry(lip,24),-200,0,400,480,true),top,0,4.6,35.35).scale.set(.98,.98,1);
  mesh(slab(lip,1),side,0,0,-38.1);
  // The reverse is flat. The control cavities and engraving face the wall.
  const emblem=new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false});
  mesh(new T.PlaneGeometry(210,210),emblem,0,242,-38.3).rotation.y=pi;
  for(const [x,y,r] of [[-94,372,36],[96,122,53]]){
    circle(x,y,-39,r,3,ebony);
    loop(x,y,-40.5,r-2,.8,alloy);
    for(let j=0;j<3;j++){
      const a=j*pi*2/3;
      circle(x+(r-8)*Math.sin(a),y+(r-8)*Math.cos(a),-41.5,2,2,polished);
    }
  }
  // Neck, bound fingerboard, block inlays and actual equal-temperament frets.
  block(0,692,3,62,584,63,side);
  block(0,688,35,66,576,12,binding);
  block(0,687,42,61,578,8,grain);
  block(0,433,-37,67,64,7,alloy);
  for(const x of [-26,26])for(const y of [410,456])circle(x,y,-41,3,2,polished);
  block(0,nut,47,65,8,13,binding);
  let last=nut;
  for(let j=1;j<=22;j++){
    const y=tail+(nut-tail)*2**(-j/12);
    block(0,y,46,62,2.1,2.15,polished);
    if([1,3,5,7,9,12,15,17,19,21].includes(j)){
      const h=Math.min(27,(last-y)*.64);
      for(const s of [-1,1]){
        block(10.6*s,(y+last)/2,46,19.4,h,.6,pearl);
        block(10.6*s,(y+last)/2,46.5,9,1.5,.5,alloy).rotation.z=s*.82;
      }
    }
    last=y;
  }
  // Tapered crown and split-diamond mother-of-pearl.
  const crown=polygon([[-32,0],[-57,40],[-55,102],[-63,155],[0,141],[63,155],[55,102],[57,40],[32,0]]);
  mesh(slab(crown,51,2),side,0,nut,-19);
  mesh(slab(crown,3,1.5),binding,0,nut,33);
  mesh(slab(crown,2),dark,0,nut,37);
  for(const s of [-1,1]){
    for(const q of [-1,1]){
      const facet=polygon([[2*s,2*q],[15*s,2*q],[2*s,23*q]]);
      mesh(slab(facet,1),pearl,0,nut+81,40);
    }
    block(0,nut+119,40,48,1.5,1,alloy).rotation.z=s*.13;
  }
  const occlusion=new T.MeshBasicMaterial({color:0x080316,opacity:.52,transparent:true,depthWrite:false});
  for(let i=0;i<6;i++){
    const cast=block(stringX(i,301)+1.58,301,54.2,2.6-i*.27,185,.01,occlusion);
    cast.rotation.z=(i-2.5)*2.7/(nut-tail);
    const s=i<3?-1:1,j=i<3?i:5-i;
    const x=37*s,y=nut+35+j*39;
    circle(x,y,40,9,5,alloy);circle(x,y,48,4.8,13,polished);
    circle(x,y,-22,12,14,alloy);
    block(56*s,y,-19,45,6.5,7,alloy);
    circle(77*s,y,-19,11,9,alloy).scale.z=7;
    const at=stringX(i,nut);
    wire(x-s*4,y,48,at,nut,54,.8);
    wire(stringX(i,144),144,49,stringX(i,tail),tail,61,.68);
  }
  // Recessed twin humbuckers. Expose the pole screws and the saddle slots.
  for(const y of [250,355]){
    block(0,y,38,106,54,7,dark);
    block(0,y,42,103,51,4,alloy);
    block(0,y,46,86,45,6,ebony);
    for(const d of [-1,1]){
      wire(-48,y+d*25,44,48,y+d*25,44,.53);
      block(0,y+d*22,45,86,.82,1,dark);
    }
    for(const s of [-1,1]){
      block(0,y+10.4*s,49,80,19,5,dark);
      screw(47*s,y,44);
      for(let i=0;i<6;i++){
        const x=stringX(i,y);
        circle(x,y+10*s,52,3.45,2,s>0?alloy:polished);
        loop(x,y+10*s,52.83,3.22,.38,s>0?alloy:polished);
        loop(x,y+10*s,51.8,3.78,.28,ebony);
        if(s>0)block(x,y+10*s,53.2,4.6,.85,.4,dark).rotation.z=i*.57;
      }
    }
  }
  for(const y of [tail,144]){
    block(0,y,43,95,14,14,alloy);
    block(0,y+5,51,89,2,2,polished);
    for(const s of [-1,1]){
      circle(s*44,y,44,8,20,alloy);screw(s*44,y,54.3);
    }
    for(let i=0;i<6;i++){
      const x=stringX(i,y);
      if(y===tail){
        block(x,y,54,8,11,12,polished);block(x,y,59,2,12,2,ebony);
      }else circle(x,y,50.5,3,1,dark);
    }
  }
  for(const [x,y] of [[90,195],[138,166],[72,137],[120,108]]){
    circle(x,y,35,20,3,ebony);loop(x,y,37,18,1,polished);
    circle(x,y,42,16,10,alloy);
    for(let j=0;j<20;j++)block(x+16*Math.sin(j*pi/10),y+16*Math.cos(j*pi/10),43,1.6,1.6,9,ebony);
    circle(x,y,51,14,9,dark);loop(x,y,55,12,1,alloy);
    block(x,y+7,56,2,8,2,pearl).rotation.z=.28;
  }
  const pickupGuard=polygon([[32,279],[95,318],[69,386],[54,392],[54,328],[32,317]]);
  mesh(slab(pickupGuard,3,1),alloy,0,0,37,guard);
  mesh(slab(pickupGuard,2),plastic,0,0,41,guard);
  screw(63,379,44,guard);screw(77,320,44,guard);
  circle(-96,372,36,23,3,binding);loop(-96,372,39,21,1.4,alloy);
  circle(-96,372,42,12,7,ebony);
  wire(-96,372,42,-100,387,62,3);
  circle(-100,387,62,6,10,alloy);
  const button=circle(0,-7,0,7,12,alloy);button.rotation.x=0;
  // Bake static fittings before placing the guitar on the stand.
  batch(body);batch(guard);root.add(body,guard);
  const steelMaps=[true,false].map(wound=>{
    const map=print(128,128,(c,w,h)=>steel(c,w,h,wound));
    map.wrapT=T.RepeatWrapping;
    map.repeat.y=wound?68:1;
    return map;
  });
  const wires=Array.from({length:6},(_,i)=>{
    const mat=new T.MeshBasicMaterial({map:steelMaps[i<3?0:1]});
    const r=.86-.101*i;
    const wire=mesh(new T.CylinderGeometry(r,r,1,12,32),mat,0,0,0,root);
    const pos=wire.geometry.attributes.position;
    const base=new Float32Array(pos.count),bend=new Float32Array(pos.count);
    for(let j=0;j<pos.count;j++){
      const v=pos.getY(j)+.5,y=tail+(nut-tail)*v;
      base[j]=pos.getX(j)+stringX(i,y);
      bend[j]=Math.sin(pi*v);
      pos.setXYZ(j,base[j],y,pos.getZ(j)+61-v*7);
    }
    wire.frustumCulled=false;
    let last=0,lit=false;
    return (f,active)=>{
      if(last===f&&active===lit)return;
      if(last!==f){
        for(let j=0;j<pos.count;j++)pos.setX(j,base[j]+bend[j]*f);
        pos.needsUpdate=true;last=f;
      }
      lit=active;
      mat.color.set(active?stringColors[i]:'#ffffff').multiplyScalar(active?1.6:1);
    };
  });
  let current=-1;
  function set(id){
    if(current===id)return;
    const {paint,metal,guard:index}=parts(id);
    if(current<0||parts(current).paint!==paint){
      if(current>=0||paint!==0)paintTop(map.image.getContext('2d'),paint);
      map.needsUpdate=true;
      side.color.set(finishes[paint].deep);
    }
    etch(stamp.image.getContext('2d'),id);stamp.needsUpdate=true;
    alloy.color.set(metal?'#f2f6ff':'#ffc05b');
    guard.visible=index!==2;
    plastic.color.set(index?'#1d1823':'#ffedd1');
    current=id;
  }
  return {root,wires,set,dispose(){matcap.dispose();}};
}
