import * as T from 'three';
import { seeded } from './coastSky.js';

const {sin,cos,PI}=Math,tau=2*PI;

// Build one tapered branching plant, then stamp it onto the outer ledges.
export function fronds(type){
  const rand=seeded(784),p=[],colors=[],index=[];
  function stem(path,n=6){
    path.forEach(([x,y,z,r,w=r,tip=0],j)=>{
      for(let k=0;k<n;k++){
        const a=k/n*tau;
        const i=p.length/3,next=k===n-1?i-k:i+1;
        p.push(x+r*cos(a),y,z+w*sin(a));
        const c=.37+.63*Math.min(1,y);
        colors.push(c+tip,c+tip*1.4,c+tip*1.6);
        if(j)index.push(i-n,i,next,next,next-n,i-n);
      }
    });
  }
  if(type==='coral'){
    function split(x,y,z,angle,h,r,depth){
      const m=x+h*sin(angle),v=y+h*cos(angle),w=z+h*.37*(rand()-.5);
      const path=[[x,y,z,r],[m,v,w,r*.75]];
      if(depth===0)path.push([m,v+r,w,.004,.004,.65]);
      stem(path,5);
      if(depth>0){
        for(const s of [-1,1])split(m,v,w,angle*.66+s*(.14+rand()*.96),h*(.63+.25*rand()),r*.718,depth-1);
      }
    }
    split(0,-.063,0,0,.34,.076,4);
  }else if(type==='kelp'){
    for(let i=0;i<7;i++){
      const w=.09+rand()*.11,a=rand()*tau,h=.611+rand()*.56;
      stem(Array.from({length:10},(_,j)=>{
        const t=j/9;
        return [.36*t*cos(a)+.083*sin(t*8+a),h*t,.44*t*sin(a),.005+w*sin(t*PI),.016];
      }),4);
    }
  }else{
    const a=rand()*tau;
    stem(Array.from({length:11},(_,j)=>{
      const t=j<9?j/9.4:j===9?.963:1,r=j===10?.01:j===9?.059:j===8?.061:.042;
      return [.256*t+.101*sin(a+t*6),t,.086*cos(5*t),r,r,j>8?2:0];
    }),7);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  return geo;
}

// Keep each side of the tunnel separately cullable. In particular the
// upward view should not submit the entire sea floor.
export function scatter(scene,geo,items){
  const zones=new Map();
  for(const item of items){
    const [x,,z]=item,key=(x>0?4:0)+(z< -8?0:z<0?1:z<6?2:3);
    if(!zones.has(key))zones.set(key,[]);
    zones.get(key).push(item);
  }
  for(const list of zones.values())instances(scene,geo,list);
}

function instances(scene,geo,items){
  const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:!!geo.attributes.color}),items.length);
  const part=new T.Object3D();
  items.forEach(([x,y,z,w,h,d,color,yaw=0,roll=0],i)=>{
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(0,yaw,roll);
    part.updateMatrix();batch.setMatrixAt(i,part.matrix);batch.setColorAt(i,new T.Color(color));
  });
  scene.add(batch);
  return batch;
}

export function garden(scene){
  const rand=seeded(560),pick=a=>a[Math.floor(rand()*a.length)];
  const rocks=[],sprigs=[],leaves=[],shelves=[],anemone=[];
  const bed=new T.PlaneGeometry(106,106,52,52).rotateX(-PI/2);
  const p=bed.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    p.setY(i,-5.4+rand()*.23+.4*cos(x*.64+z*.86)+sin(x*.4-z*.37));
  }
  bed.computeVertexNormals();
  scene.add(new T.Mesh(bed,new T.MeshLambertMaterial({color:0x61a1a0})));
  for(let i=0;i<87;i++){
    const a=i*tau/87,r=23+rand()*17;
    rocks.push([r*cos(a),-6,r*sin(a),3+rand()*3,3+rand()*(sin(a)<-.81?4:8),4,0x11455a,a]);
  }
  function ledge(x,y,z,w){
    const hue=pick([0x134855,0x193b5e,0x235668,0x155766]);
    rocks.push([x,y-1.78*w,z,1.35*w,1.88*w,1.22*w,hue,rand()*tau]);
    for(let i=0;i<9;i++){
      const a=i*2.41,r=rand()*w,u=x+r*cos(a),v=z+r*sin(a);
      const l=.18+.37*rand(),b=y-r*r*.62/w;
      rocks.push([u,b-.49*l,v,l*1.19,l,l,hue,rand()*tau]);
      if(i%3===0){
        const height=(.43+rand()*1.21)*w;
        leaves.push([u,b,v,.66*w,height,w*.613,pick([0x35ceb5,0x68dea6,0x2aa7af]),a]);
      }else if(i%3===1){
        const h=.42+rand()*.69;
        sprigs.push([u,b,v,h*1.41,h,h,pick([0xff4664,0xff8752,0xffbea2,0xf64fa1]),.7+a*.36]);
      }else{
        const dye=pick([0xffac58,0xd76dac,0xd395ff,0x66e6cd]);
        for(let j=0;j<5;j++){
          const d=(.546+rand()*.27)*l;
          shelves.push([u+.42*l*cos(j*2),b+j*.108,v+.43*l*sin(j*2),d*1.52,d*.24,d,dye,2*j,.21]);
        }
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const y=-1.79+rand()*1.64;
      ledge(s*(6.79+rand()*3.71),y,i*2.86-14,1+rand());
    }
    ledge(3.79*s,.11,-9.61,1.24);
    ledge(6.83*s,.24,-11.61,1.27);
    ledge(3.69*s,-1.22,-4.64,1.32);
    ledge(4.3*s,-1.29,1.3,1.52);
    ledge(4.65*s,-.64,6.82,1.34);
    ledge(3.51*s,-.93,-11.94,1.45);
    ledge(5.17*s,-.17,9,1.19);
  }
  ledge(-5.37,-.166,4.03,1.46);
  ledge(-6.33,.12,2.28,1.16);
  ledge(-6.23,.79,5.85,1.35);
  ledge(-7.72,1.13,1.42,1.62);
  for(let i=0;i<167;i++){
    const a=i*2.4,r=Math.sqrt(rand()),h=.64+.34*rand()+.59*r+.26*sin(3*a);
    const x=-5.36+r*cos(a),z=3.95+1.29*r*sin(a);
    anemone.push([x,-.28,z,1.06,h*.875,.98,pick([0xff7485,0xff516c,0xffaa86,0xff9d72]),-a]);
  }
  scatter(scene,new T.DodecahedronGeometry(1,0),rocks);
  scatter(scene,new T.SphereGeometry(1,9,5),shelves);
  scatter(scene,fronds('kelp'),leaves.filter(([x,,z])=>x< -5.6||x>0||z<2||z>5.9));
  scatter(scene,fronds('coral'),sprigs);
  const fingers=instances(scene,fronds('anemone'),anemone);
  const tips=fingers.geometry.attributes.position,rest=tips.array.slice();
  return t=>{
    for(let i=0;i<tips.count;i++){
      const y=rest[3*i+1];
      tips.setX(i,rest[3*i]+.125*y*sin(4*t+y*6.3));
      tips.setZ(i,rest[3*i+2]+.086*y*cos(4*t+y*4));
    }
    tips.needsUpdate=true;
  };
}

// The shoals follow closed elliptical paths outside the walking volume.
export function shoals(scene,deep=false){
  const rand=seeded(207),rows=[],fish=[];
  function school(n,cx,cy,cz,rx,rz,span,size,ink){
    for(let i=0;i<n;i++){
      const a=rand()*span;
      rows.push([cx,cy+rand()*1.04+sin(a)*.71,cz,rx+rand()*1.49,rz+rand()*.91,a,size*(.66+.61*rand())]);
      fish.push([0,0,0,1,1,1,i%3?ink:0xd0ffff]);
    }
  }
  school(81,0,6.43,-19,9,3,4.8,.42,0x84d6eb);
  school(48,0,-.33,deep?-7:-16,7.1,deep?1.2:4.17,4.11,.34,0xffce4b);
  school(44,0,7.18,1,6.34,5.46,3.85,.37,0x9dd9e1);
  for(const s of [-1,1]){
    school(29,s*9.81,.91,3,3,6.21,3.6,.46,0xffcd57);
    school(49,s*13.62,4.41,-2,3.36,7.35,3.57,.42,0x79d5df);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    .52,0,0, .1,.22,0, .1,0,.13, .1,-.22,0, .1,0,-.13, -.36,0,0,
    -.57,.19,.012, -.57,-.19,.012, -.61,0,-.041
  ],3));
  geo.setIndex([0,1,2,0,2,3,0,3,4,0,4,1,5,2,1,5,3,2,5,4,3,5,1,4,5,6,7,5,7,8,5,8,6]);
  geo.computeVertexNormals();
  const fleet=instances(scene,geo,fish),part=new T.Object3D();
  fleet.material.side=T.DoubleSide;fleet.frustumCulled=false;
  const positions=[];
  for(let i=0;i<870;i++){
    const s=i%2?1:-1;
    positions.push(s*(3.25+rand()*14),rand()*16-5,rand()*30-18);
  }
  for(const [x,z] of [[-2.49,-10.61],[3.54,-11.7],[5.07,.89],[-4.38,2.68],[-5.82,5.45],[5.31,-3.87]]){
    for(let i=0;i<67;i++)positions.push(x+.177*rand(),rand()*13-3.24,z+.286*rand());
  }
  const air=new T.BufferGeometry(),dots=new T.BufferAttribute(new Float32Array(positions),3);
  air.setAttribute('position',dots);
  const glints=new T.Points(air,new T.PointsMaterial({color:0xcafffa,size:.032,opacity:.64,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  glints.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float r=length(gl_PointCoord-.5);
      if(r>.5)discard;
      diffuseColor.a*=.48+smoothstep(.25,.44,r);
      #include <opaque_fragment>`);
  };
  scene.add(glints);
  return t=>{
    for(let i=0;i<dots.count;i++){
      const a=i*3,f=i<870?.19:1;
      dots.setXYZ(i,positions[a]+f*(.11*sin(6*t+i)+.13*sin(i+t)),
        (positions[a+1]+5+t*16/tau)%16-5,positions[a+2]+.083*cos(i+3*t));
    }
    dots.needsUpdate=true;
    rows.forEach(([cx,cy,cz,rx,rz,a,size],i)=>{
      const b=t+a;
      part.position.set(cx+rx*cos(b),cy+.175*sin(i+5*t),cz+rz*sin(b));
      part.rotation.set(0,Math.atan2(-rz*cos(b),-rx*sin(b))+.29*sin(17*t+i),.19*cos(5*t+i));
      part.scale.setScalar(size);part.updateMatrix();fleet.setMatrixAt(i,part.matrix);
    });
    fleet.instanceMatrix.needsUpdate=true;
  };
}
