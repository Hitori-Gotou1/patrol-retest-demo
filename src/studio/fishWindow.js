import * as T from 'three';
import { batch } from './kit.js';
import { print } from './prints.js';
import { fishSky, glass, shopSign, ripples } from './fishPrints.js';
import { fishWindow } from './streetLayout.js';

// Work in storefront coordinates. +X is right as seen from the street,
// +Z points out of the glass, the diorama recedes into the former shutter.
export function windowGroup(parent){
  const group=new T.Group();
  group.position.set(fishWindow.x,0,fishWindow.z);
  group.rotation.y=-Math.PI/2;
  parent.add(group);
  return group;
}

export function buildWindow(kit,tank){
  const root=windowGroup(kit.fixed);
  const box=(x,y,z,w,h,d,ink)=>kit.box(x,y,z,w,h,d,ink,0,root);
  const rod=(x,y,z,r,h,ink)=>kit.rod(x,y,z,r,h,ink,root);
  const panel=(x,y,z,w,h,ink)=>kit.panel(x,y,z,w,h,ink,0,0,root);
  const ink='#1d1731',brass='#d68d54',wood='#984632';
  const gold=kit.lit('#ffcb65'), lamp=kit.lit('#ffe2a6'),red=kit.lit('#ff513d');
  const glow=kit.glow('#ff714a',.65),water=kit.lit('#91ffff');
  const bounce=kit.glow('#43efff',.38);
  box(0,.29,-.62,3.87,.61,1.35,ink);
  box(0,2.53,-.62,3.87,.65,1.35,ink);
  for(let j=-20;j<=20;j++)box(j*.086,.31,.064,.065,.56,.033,j%2?wood:'#6b3330');
  for(const y of [.075,.56,2.24,2.74]){
    box(0,y,.088,3.59,.091,.095,ink);
    box(0,y+.024,.138,3.59,.012,.01,brass);
  }
  // The small recess below the glass holds the original two-fish print.
  box(0,.316,.1,.64,.474,.057,brass);
  box(0,.316,.134,.612,.448,.012,ink);
  const sign=new T.MeshBasicMaterial({map:print(1536,192,shopSign)});
  panel(0,2.488,.134,3.37,.421,sign);
  for(let i=-8;i<=8;i++)box(i*.204,2.813,.055,.2,.037,.51,'#21587b').rotation.x=.15;
  for(const s of [-1,1]){
    box(s*1.833,1.4,-.612,.216,2.83,1.4,ink);
    box(s*1.766,1.413,.049,.106,2.71,.1,wood);
    box(s*1.718,1.4,.105,.021,2.8,.017,brass);
    box(s*1.696,1.408,.029,.016,1.59,.021,water);
    const x=1.547*s;
    rod(x,2.55,.195,.012,.47,ink);
    kit.mesh(root,new T.SphereGeometry(.148,20,16),red,x,2.45,.193).scale.y=1.45;
    for(let j=-5;j<=5;j++){
      const radius=.151*Math.sqrt(1-(j/6)**2);
      rod(x,2.45+j*.0356,.193,radius,.007,'#9f3321');
    }
    for(const y of [2.245,2.65])rod(x,y,.193,.086,.048,ink);
    panel(x,2.42,.352,1,1.02,glow);
    panel(s*.94,.598,.049,2.32,1.21,bounce);
    // Wooden air vents and brass studs under the sill.
    for(const j of [-1,1])rod(s*(.96+j*.52),.314,.117,.018,.31,brass);
  }
  for(const y of [.608,2.203]){
    box(0,y,-.631,3.52,.036,1.466,'#17465c');
    box(0,y,.105,3.405,.026,.028,water);
  }
  panel(0,1.41,.004,3.38,1.58,new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:print(768,352,glass)
  }));
  const shimmer=new T.MeshBasicMaterial({map:print(768,384,ripples)});
  for(const s of [-1,1])kit.panel(0,1.41+s*.766,-.635,3.45,1.29,shimmer,0,s*kit.turn,root);
  let sunset;
  for(const side of [-1,1]){
    const sky=new T.MeshBasicMaterial({map:print(1536,704,fishSky(side>0))});
    panel(0,1.412,-1.29+side*.003,3.52,1.61,sky);
    // Wrap a narrow slice of the same skyline into the side glass.
    for(const s of [-1,1]){
      const plane=kit.panel(s*(1.715-side*.002),1.412,-.63,1.306,1.61,sky,-s*kit.turn,0,root);
      const uv=plane.geometry.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(s>0?1:.23)-.23*uv.getX(j));
    }
    if(side>0){
      sky.transparent=true;
      sky.opacity=0;
      sky.depthWrite=false;
      sunset=sky;
    }
  }
  // A pocket-size railway with a pink commuter train, shop windows and red
  // lights at the crossing. Separate depths give real parallax at the glass.
  box(0,.926,-1.01,3.42,.065,.18,'#172442');
  box(0,.943,-.905,3.42,.012,.014,'#58708c');
  for(let j=-3;j<=3;j++){
    box(.48*j,.765,-1.01,.068,.31,.12,'#223250');
    box(.48*j,.87,-1.01,.16,.06,.14,'#293858');
  }
  // All cars share a single vertex-coloured mesh. Side walls mask the
  // ends of the track so the train can loop beyond the visible glass.
  const train=new T.Group();
  const paint=kit.lit('#fff');
  paint.vertexColors=true;
  function part(x,y,z,w,h,d,tint){
    const geometry=kit.box(x,y,z,w,h,d,paint,0,train).geometry;
    const colour=new T.Color(tint);
    const rgb=new Float32Array(geometry.attributes.position.count*3);
    for(let k=0;k<rgb.length;k+=3)colour.toArray(rgb,k);
    geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
  }
  for(let j=-1;j<=1;j++){
    const x=j*.491;
    part(x,1.046,-1.037,.477,.147,.136,'#c695af');
    part(x,1.012,-.966,.477,.021,.01,'#ff4351');
    part(x,1.125,-1.037,.445,.017,.117,'#594464');
    for(let k=-3;k<=3;k++){
      part(x+k*.062,1.065,-.957,.056,.055,.009,ink);
      part(x+k*.062,1.065,-.951,.047,.046,.007,k%3?'#ffe4b7':'#ffcb65');
    }
    for(const side of [-1,1])part(x+side*.17,.966,-1.037,.059,.019,.105,ink);
  }
  for(const side of [-1,1])part(.702,1.012,-1.037+side*.046,.071,.02,.02,'#fffedd');
  batch(train);tank.add(train);
  for(let j=-5;j<=5;j++){
    if(j===0)continue;
    const x=.29*j,top=.787+.036*(Math.abs(j)%3);
    box(x,.72,-.69,.273,.22,.28,j%2?'#2f3457':ink);
    box(x,top,-.525,.28,.038,.128,j%2?'#1691a9':'#dd3150').rotation.x=.26;
    for(let k=-2;k<=2;k++)box(x+k*.048,top-.079,-.543,.036,.087,.02,k%2?lamp:gold);
    box(x,top+.042,-.547,.21,.047,.02,j%2?water:red);
  }
  for(const s of [-1,1]){
    const x=.153*s;
    rod(x,.77,-.454,.009,.316,ink);
    for(const dir of [-1,1])box(x,.914,-.454,.098,.017,.018,gold).rotation.z=dir*.78;
    for(const i of [-1,1])box(x+i*.017,.86,-.448,.027,.03,.02,red);
  }

  let seed=143;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<132;i++){
    const x=3.38*random()-1.69;
    const stone=kit.mesh(root,new T.DodecahedronGeometry(.014+random()*.046),
      ['#8bd6d8','#6287ba','#3e476b','#ffe3b8'][i%4],x,.635,-.5*random()-.06);
    stone.scale.set(1.38,.71,1);stone.rotation.y=random()*6;
  }
  // Two curved leaf banks framing the street, clear in the centre.
  for(const s of [-1,1])for(let i=0;i<39;i++){
    const x=(1.02+random()*.65)*s,y=.618,z=-.72*random()-.09;
    const h=(Math.abs(x)-.94)*(.32+.95*random()),w=.015+.056*random();
    const leaf=new T.PlaneGeometry(1,1,1,8),p=leaf.attributes.position;
    const tilt=.32*(random()-.5);
    for(let k=0;k<p.count;k++){
      const t=.5+p.getY(k);
      p.setXYZ(k,t*tilt+.032*Math.sin(6*t+i)+(k%2?1:-1)*w*Math.sin(Math.PI*t)**.54,h*t,.032*Math.cos(t*5));
    }
    leaf.computeVertexNormals();
    kit.mesh(root,leaf,['#14d6ae','#089481','#205c73','#a6e375'][i%4],x,y,z);
  }
  const cyan=new T.Color('#8ffffa'),apricot=new T.Color('#ffcd7e');
  return (blend,time)=>{
    train.position.x=(2.91+5.12*time/12)%5.12-2.56;
    sunset.opacity=blend;
    water.color.lerpColors(cyan,apricot,blend);
    bounce.color.copy(water.color);
  };
}
