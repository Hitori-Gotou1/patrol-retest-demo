import * as T from 'three';
import { batch } from './kit.js';
import { print, wash } from './prints.js';
import { pitchColors } from './tapes.js';
import { plaza, marquee, tickets, stub } from './parkArt.js';

const tau=2*Math.PI,pi=Math.PI;
const plum='#4c2555',blue='#31519b',red='#d43154',rose='#ff7196',cream='#ffeabc',
  gold='#efa439',mint='#30bbb9',ink='#242042',lilac='#9870d9';
const up=new T.Vector3(0,1,0);
const wheelX=-96,axle=202,wheelZ=-115,radius=139;
export const carousel={x:168,z:83};
export function cabinAt(i,phase){
  const a=tau*(phase-i/8);
  return {x:wheelX+Math.sin(a)*radius,y:axle-Math.cos(a)*radius,z:wheelZ+39};
}

// Local dimensions are millimetres on an open 60 cm book. Each independently
// moving piece is batched once, including its trim and all of its lamps.
export function buildFairground(){
  const root=new T.Group(),paints=new Map(),fixed=new Set(),bulbs=[];
  const lit=color=>new T.MeshBasicMaterial({color});
  const bulb=lit('#fff0ac'),pearl=lit('#ffdda3'),neon=lit('#ff83bc'),ice=lit('#87ffef');
  const texture=(w,h,art)=>new T.MeshBasicMaterial({map:print(w,h,art)});
  const aura=print(128,128,wash);
  const shine=new T.MeshBasicMaterial({map:aura,color:'#ffb332',transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide});
  shine.forceSinglePass=true;
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  let part;
  function model(parent,x,y,z,build){
    part=new T.Group();
    build();
    batch(part,fixed,Infinity);
    part.position.set(x,y,z);parent.add(part);return part;
  }
  function mesh(geo,color,x,y,z){
    if(typeof color==='string'){
      if(!paints.has(color)){
        const paint=new T.MeshLambertMaterial({color});
        paints.set(color,paint);fixed.add(paint);
      }
      color=paints.get(color);
    }
    const m=new T.Mesh(geo,color);m.position.set(x,y,z);part.add(m);return m;
  }
  const box=(x,y,z,w,h,d,color)=>mesh(new T.BoxGeometry(w,h,d),color,x,y,z);
  const tube=(x,y,z,r,h,color,top=r,n=24)=>mesh(new T.CylinderGeometry(top,r,h,n),color,x,y,z);
  const ring=(x,y,z,r,d,color,n=64)=>mesh(new T.TorusGeometry(r,d,6,n),color,x,y,z);
  const plane=(x,y,z,w,h,color)=>mesh(new T.PlaneGeometry(w,h),color,x,y,z);
  const orb=(x,y,z,r,color)=>mesh(new T.SphereGeometry(r,10,7),color,x,y,z);
  function bar(x,y,z,X,Y,Z,r,color){
    const v=new T.Vector3(X-x,Y-y,Z-z);
    tube((x+X)/2,(y+Y)/2,(z+Z)/2,r,v.length(),color,r,7).quaternion.setFromUnitVectors(up,v.normalize());
  }
  function spark(x,y,z,r,color=bulb,halo=0){
    orb(x,y,z,r,color);
    if(halo)plane(x,y,z+r*.5,halo,halo,shine);
  }
  function cut(path,x,y,z,d,col){
    return mesh(new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false,curveSegments:9}),col,x,y,z);
  }
  function star(x,y,z,r,color,d=1){
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*tau/10,l=i%2?r*.49:r;
      if(!i)shape.moveTo(0,l);
      else shape.lineTo(l*Math.sin(a),l*Math.cos(a));
    }
    return cut(shape,x,y,z,d,color);
  }
  function radial(n,r,run){
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      run(r*Math.sin(a),-r*Math.cos(a),a,i);
    }
  }
  function pennant(x,y,z,col){
    bar(x,y,z,x,y+31,z,1,gold);
    const p=new T.Shape();p.moveTo(0,0);p.lineTo(27,10);p.quadraticCurveTo(12,17,0,14);
    cut(p,x,y+14,z,1,col);
    orb(x,y+31,z,2.6,bulb);
  }

  const shade=new T.MeshBasicMaterial({map:aura,color:ink,transparent:true,opacity:.91,depthWrite:false});
  const board=model(root,0,0,0,()=>{
    box(0,3,0,602,6,422,plum);
    box(0,6,0,601,3,421,gold);
    plane(0,8,0,600,420,texture(1536,1076,plaza)).rotation.x=-pi/2;
    for(const [x,z,w,d] of [[-96,-92,367,150],[-210,91,157,102],[168,83,238,228]]){
      plane(x,8.6,z,w,d,shade).rotation.x=-pi/2;
    }
    for(const x of [-292,292]){
      for(let i=0;i<11;i++){
        const z=-179+i*36;
        tube(x,17,z,1.4,18,gold);
        spark(x,27,z,2,pearl);
      }
      bar(x,22,-179,x,22,181,1,red);
    }
  });

  const tower=group(root,wheelX,9,wheelZ);
  model(tower,0,0,0,()=>{
    box(0,7,6,203,14,67,blue);
    box(0,14,6,205,4,69,gold);
    for(const side of [-1,1]){
      for(const z of [-24,14]){
        bar(side*82,12,z,0,193,z,6.6,red);
        bar(side*82,12,z+5,0,193,z+5,2.5,cream);
        for(let j=0;j<12;j++)spark(side*82*(1-j/12),12+181*j/12,z+7,1.8,bulb);
      }
      box(side*80,21,-4,24,16,53,plum);
    }
    tube(0,193,0,7,62,gold).rotation.x=pi/2;
  });
  const wheel=model(tower,0,axle-9,0,()=>{
    for(const z of [0,-13]){
      ring(0,0,z,139,3.6,red,96);ring(0,0,z,122,2.5,gold,96);
      radial(32,139,(x,y,a,i)=>{
        const b=a+pi/32;
        bar(x,y,z,122*Math.sin(b),-122*Math.cos(b),z,1.6,cream);
        if(i%2===0)bar(x,y,0,x,y,-13,2,red);
      });
    }
    radial(16,124,(x,y,a,i)=>{
      bar(0,0,0,x,y,0,2.8,i%2?mint:red);
      bar(x,y,0,51*Math.sin(a+.39),-51*Math.cos(a+.39),0,1.3,gold);
      bar(x,y,0,51*Math.sin(a-.39),-51*Math.cos(a-.39),0,1.3,gold);
      for(let j=2;j<=7;j++)spark(x*j/7,y*j/7,2,1.65,i%2?ice:neon);
    });
    for(const r of [38,75,106])ring(0,0,2,r,1.2,r===75?neon:cream);
    radial(96,139,(x,y,a,i)=>spark(x,y,3.5,2.25,i%3?bulb:neon,i%4?0:25));
    radial(48,122,(x,y)=>spark(x,y,3,1.65,ice));
    radial(8,139,(x,y)=>tube(x,y,21,2.3,48,gold).rotation.x=pi/2);
    radial(8,89,(x,y)=>star(x,y,4,8,bulb));
  });
  model(tower,0,axle-9,24,()=>{
    tube(0,0,0,29,6,plum).rotation.x=pi/2;
    ring(0,0,5,28,3,gold);
    star(0,0,4,25,neon,2);star(0,0,7,20,bulb);
    radial(22,28,(x,y)=>spark(x,y,8,1.7,bulb));
    plane(0,0,10,87,87,shine);
  });
  const selected=model(tower,0,0,0,()=>{
    star(0,14,22,10,gold);star(0,14,24,8,bulb);
    plane(0,14,26,45,45,shine);
  });
  const cabins=Array.from({length:8},(_,i)=>{
    const paint=new T.MeshLambertMaterial(),window=lit('#ffe5a6');
    bulbs.push({paint,window});
    return model(tower,0,0,0,()=>{
      tube(0,-6,0,1.8,12,gold);
      orb(0,0,0,3.6,plum);
      tube(0,-14,0,25,11,paint,10,12);
      tube(0,-12,0,18,1,gold,16,12);
      tube(0,-19,0,25,2,cream,25,12);
      tube(0,-29,0,20,19,window,20,12);
      radial(8,20,(x,z)=>tube(x,-28,z,1.9,20,plum,1.9,6));
      tube(0,-40,0,20,13,paint,23,12);
      tube(0,-46,0,14,4,gold,20,12);
      ring(0,-35,0,22,1,cream,24).rotation.x=pi/2;
      tube(0,-41,21,7,2,plum).rotation.x=pi/2;
      plane(0,-41,22.2,10,12,texture(72,84,c=>{
        c.fillStyle=plum;c.fillRect(0,0,72,84);c.fillStyle=cream;
        c.textAlign='center';c.font='900 74px sans-serif';c.fillText(i+1,36,69);
      }));
      plane(0,-27,22,44,27,shine);
    });
  });

  // Carousel. Horses face along the tangent to the turntable.
  const merry=group(root,carousel.x,9,carousel.z);
  const ridings=group(merry);
  model(merry,0,0,0,()=>{
    for(const [y,r,h,m] of [[3,105,6,plum],[7,104,2,gold],[9,101,3,red]])tube(0,y,0,r,h,m,r,48);
    radial(36,102,(x,z)=>spark(x,6,z,1.45,bulb));
    tube(0,77,0,18,132,cream);
    for(const y of [19,31,106,124])tube(0,y,0,22,4,gold);
    for(let i=0;i<8;i++){
      const a=i*pi/4;
      bar(18*Math.cos(a),30,18*Math.sin(a),18*Math.cos(a),106,18*Math.sin(a),2.1,red);
    }
  });
  model(ridings,0,0,0,()=>{
    tube(0,12,0,99,3,'#e68459',99,48);
    for(const r of [49,91])ring(0,14,0,r,2,cream,48).rotation.x=pi/2;
    tube(0,111,0,102,6,plum,102,48);
    radial(18,97,(x,z,a,i)=>{
      const base=a+pi-pi/18;
      for(const [r,t,h,y] of [[106,60,18,133],[60,27,24,154],[27,6,25,178.5]]){
        mesh(new T.CylinderGeometry(t,r,h,4,1,true,base,pi/9),i%2?red:cream,0,y,0);
      }
      bar(x*.36,107,z*.36,x,107,z,2.6,gold);
      const scallop=orb(x,115,z,18,i%2?rose:red);
      scallop.scale.set(1,.8,.38);scallop.rotation.y=-a;
      const edging=orb(x*.99,113,z*.99,18,gold);
      edging.scale.set(1,.8,.38);edging.rotation.y=-a;
      const jewel=orb(x*1.08,116,z*1.08,6,pearl);
      jewel.scale.y=1.23;
      spark(x*1.06,106,z*1.06,2.3,bulb,21);
    });
    for(const [y,r,d,col] of [[112,102,3,gold],[126,105,3,gold],[130,96,1.25,pearl],[166,27,3,gold]]){
      ring(0,y,0,r,d,col).rotation.x=pi/2;
    }
    radial(54,106,(x,z)=>spark(x,126,z,2.1,bulb));
    orb(0,191,0,7,gold);
    pennant(0,188,0,red);
    radial(6,71,(x,z)=>{
      tube(x,60,z,1.86,94,gold);
      for(const y of [15,104])tube(x,y,z,4,6,plum);
    });
  });
  const horses=[];
  const silhouette=new T.Shape();
  silhouette.moveTo(-18,6);
  silhouette.bezierCurveTo(-9,12,1,3,6,12);
  silhouette.quadraticCurveTo(8,26,16,22);
  silhouette.lineTo(19,26);silhouette.lineTo(19,20);silhouette.lineTo(28,14);
  silhouette.quadraticCurveTo(29,8,23,9);silhouette.lineTo(17,12);silhouette.lineTo(16,0);
  silhouette.lineTo(24,3);silhouette.lineTo(29,-6);silhouette.lineTo(26,-8);silhouette.lineTo(22,-2);
  silhouette.lineTo(14,-5);silhouette.lineTo(22,-13);silhouette.lineTo(19,-16);silhouette.lineTo(9,-6);
  silhouette.quadraticCurveTo(4,-9,-8,-5);
  silhouette.lineTo(-19,-16);silhouette.lineTo(-23,-15);silhouette.lineTo(-16,-5);
  silhouette.lineTo(-26,-10);silhouette.lineTo(-29,-7);silhouette.lineTo(-21,-1);
  silhouette.quadraticCurveTo(-22,4,-18,6);
  radial(6,71,(x,z,a,i)=>{
    const trim=[rose,blue,mint,red,lilac,red][i];
    const horse=model(ridings,x,49,z,()=>{
      cut(silhouette,0,0,-4,8,cream);
      for(let j=0;j<6;j++){
        orb(11-j*1.46,20-j*j*.51,0,4-j*.14,trim);
        orb(-20-j*2,5+Math.sin(j*.83)*4.3,0,4-j*.39,trim);
      }
      orb(0,5,0,9,trim).scale.set(1.1,.7,.8);
      box(0,8,0,16,3,13,gold);
      for(const side of [-1,1]){
        star(0,5,side*7,4.2,bulb);
        orb(17,17,side*4,1.26,ink);
        bar(22,18,side*4,24,9,side*4,.84,red);
        bar(24,10,side*4,8,5,side*5,.65,gold);
      }
      tube(19,25,0,1.95,10,gold,.1,7).rotation.z=-.48;
    });
    horse.rotation.y=a+pi;
    horses.push(horse);
  });

  // Folded scenery at the back of the page.
  const city=model(root,0,9,-164,()=>{
    // Strings hang from the two back corners and the centre fold.
    for(const x of [-290,0,290]){
      const h=x?402:419;
      bar(x,0,-31,x,h,-31,1.5,gold);
      spark(x,h,-31,4,bulb,39);
    }
    for(const side of [-1,1]){
      function height(u){return 419-u*17-37*Math.sin(u*pi);}
      const v=new T.Shape();v.moveTo(-8,0);v.lineTo(8,0);v.lineTo(0,-16);
      for(let i=1;i<=16;i++){
        const u=i/16,x=side*290*u,y=height(u);
        bar(x-side*290/16,height(u-1/16),-31,x,y,-31,.93,plum);
        if(i%2)cut(v,x,y,-31,1,[red,mint,rose,gold][i>>1&3]);
        else if(i<16)spark(x,y-3,-31,2.8,bulb,23);
      }
    }
    for(const [x,h,r,color,cap] of [[-255,56,19,mint,red],[72,94,24,rose,blue],
      [239,100,27,cream,red],[206,147,28,rose,lilac],[115,120,24,cream,red],[162,175,31,cream,blue]]){
      tube(x,h/2,0,r,h,color,r,8);
      tube(x,h,0,r+5,9,gold,r+5,8);
      tube(x,h+r,0,r+9,r*2,cap,2,8);
      for(let y=26;y<h-9;y+=30){
        box(x,y,r-1,11,15,2,plum);
        box(x,y,r,8,13,2,bulb);
        orb(x,y+6,r,4,bulb);
        for(const side of [-1,1])box(x+side*r*.66,y,r*.69,6,12,2,pearl).rotation.y=side*pi/4;
      }
      pennant(x,h+r*2,0,cap===red?blue:red);
    }
    const moon=new T.Shape();
    moon.absarc(0,0,49,pi*.34,pi*1.8,false);
    moon.bezierCurveTo(-13,-33,-23,24,49*Math.cos(pi*.34),49*Math.sin(pi*.34));
    bar(102,72,-1,102,301,-1,.9,gold);
    cut(moon,100,293,0,3,bulb).rotation.z=.27;
    plane(90,291,4,179,179,shine);
    for(const [i,x] of [-274,-238,157,210,275].entries()){
      const y=[247,304,323,271,202][i];
      bar(x,0,0,x,y,0,1,gold);
      star(x,y,0,i%2?13:19,i%2?neon:bulb);
      plane(x,y,3,76,76,shine);
    }
    for(const [x,y] of [[-252,165],[231,145],[37,212]]){
      for(let j=-2;j<=2;j++)orb(x+j*16,y+8*Math.cos(j*2),-31,23-Math.abs(j)*3,cream).scale.z=.13;
    }
  });
  const kiosk=model(root,-210,9,96,()=>{
    box(0,5,0,95,10,51,plum);
    box(0,47,0,83,76,44,red);
    box(0,61,23,70,38,2,gold);
    box(0,61,24,63,33,3,ink);
    for(let i=-3;i<=3;i++)box(i*11,22,23,8,28,2,i%2?cream:rose);
    for(const x of [-36,36])box(x,43,25,5,82,5,gold);
    box(0,40,27,88,4,15,cream);
    for(let i=-4;i<=4;i++){
      box(i*11,84,27,11,4,35,i%2?cream:red).rotation.x=.39;
      box(i*11,72,42,11,9,3,i%2?cream:red);
      spark(i*11,68,44,1.7,bulb,16);
    }
    box(0,101,0,102,27,11,plum);
    plane(0,101,6,99,24,texture(512,128,tickets));
    plane(0,54,29,17,21,texture(152,184,stub));
    for(const side of [-1,1]){
      tube(side*43,111,0,1,30,gold);
      star(side*43,129,0,9,bulb);
    }
  });
  kiosk.rotation.y=.25;
  const gate=model(root,-45,9,176,()=>{
    for(const side of [-1,1]){
      const x=side*58;
      tube(x,21,0,3.5,42,red);
      tube(x,5,0,6,10,gold);
      for(let j=0;j<4;j++)tube(x,10+j*8,0,3.8,3,cream);
      orb(x,60,0,4,bulb);
    }
    box(0,42,0,137,29,9,gold);
    plane(0,42,5,133,26,texture(660,130,marquee));
    for(let j=-8;j<=8;j++)spark(j*7,57,4,1.55,bulb,j%2?0:13);
  });
  const garden=model(root,0,9,0,()=>{
    for(const [x,z,h] of [[-277,93,35],[-250,155,45],[-175,153,30],[-144,178,39],
      [-263,-68,83],[-238,-27,54],[51,142,35],[29,167,48],[55,-93,75],[264,-82,67],[263,-38,51],[250,165,42]]){
      plane(x,.9,z,51,43,shade).rotation.x=-pi/2;
      tube(x,h/2,z,3,h,plum);
      tube(x,h*.71,z,h*.36,h*.83,mint,0,8);
      tube(x,h,z,h*.28,h*.78,'#6dcdbc',0,8);
      orb(x,1.41*h,z,2.4,gold);
    }
    for(const side of [-1,1]){
      const x=side*270,z=side>0?112:20;
      for(let i=-1;i<=1;i++){
        const h=162+Math.sin(i*2+side)*23;
        bar(x,0,z,x+i*18,h,z,1,cream);
        const bal=orb(x+i*18,h,z+Math.abs(i)*6,13,[neon,ice,pearl][i+1]);
        bal.scale.y=1.31;
        orb(x+i*18-4,h+7,z+11+Math.abs(i)*6,2.5,bulb);
      }
    }
    for(let side=0;side<2;side++){
      const left=side?14:-269,right=side?275:-102;
      for(let i=0;i<=12;i++){
        const x=T.MathUtils.lerp(left,right,i/12);
        if(i===0||i===12)tube(x,21,184,2,42,gold);
        const y=40-18*Math.sin(i*pi/12);
        if(i)bar(x-(right-left)/12,40-18*Math.sin((i-1)*pi/12),184,x,y,184,.96,ink);
        spark(x,y-3,184,2.6,i%2?ice:bulb,17);
      }
    }
  });
  const lifts=[board,city,tower,merry,kiosk,gate,garden];
  function paint(notes){
    for(const [i,{paint,window}] of bulbs.entries()){
      paint.color.set(pitchColors[notes[i]]||'#655e83').offsetHSL(0,.16,-.142);
      paint.emissive.copy(paint.color).multiplyScalar(.16);
      window.color.set(notes[i]?'#ffd788':'#392445');
    }
  }
  function arrange(phase,seat,night,rise){
    wheel.rotation.z=tau*phase;
    for(const [i,cabin] of cabins.entries()){
      const {x,y}=cabinAt(i,phase);
      cabin.position.set(x-wheelX,y-9,39);
      if(i===seat)selected.position.copy(cabin.position);
    }
    ridings.rotation.y=-tau*phase*2;
    horses.forEach((m,i)=>{m.position.y=54+12*Math.sin(phase*tau*4+i*pi/3);});
    shine.opacity=.19+night*.65;
    lifts.forEach((m,i)=>{
      const t=T.MathUtils.smootherstep(rise,.06*i,.57+.07*i);
      m.visible=t>0;
      m.scale.y=Math.max(.001,t);
      if(i)m.rotation.x=(1-t)*-.34;
    });
  }
  return {root,paint,arrange,cabins,merry};
}
