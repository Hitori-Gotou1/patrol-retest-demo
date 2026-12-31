import * as T from 'three';
import { createKit } from './kit.js';
import { print } from './prints.js';
import { seeded } from './coastSky.js';

const ink='#252d49',sand='#e99d59',white='#ffe5bf',red='#d83c32';
const rock=['#56405a','#493754','#48394b','#6b515d','#8c6265'];
function tide(seed){
  const random=seeded(seed);
  return print(512,1024,(c,w,h)=>{
    for(let i=0;i<6500;i++){
      const x=random(),y=random(),v=random();
      c.fillStyle='#fff';
      c.globalAlpha=(.1+v*.9)*Math.pow(Math.max(0,1-2*Math.abs(x-.5)),2)*(1-y);
      c.fillRect(x*w,y*h,3+v*57,1+v*6);
    }
  });
}
function seaGate(k,stone,pine,light){
  const {fixed,mesh,box,rod,cable}=k;
  const random=seeded(758);
  // A clear 11 m opening. The inside faces are cut all the way through.
  const profile=[[-15,-1.72],[-14,5],[-12,6.9],[-9.1,8.15],[-4,7.72],[-2,7.31],
    [1,7.68],[3.8,7.2],[6.76,8.32],[11.3,7.48],[15,4.4],[16,-1.72],
    [5.84,-1.72],[6.27,1],[5.46,2.94],[3.9,4.14],[1,4.94],[-1.6,4.85],[-4,4.1],[-5.86,2.55],[-5.56,-1.72]];
  const gate=new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)));
  mesh(fixed,new T.ExtrudeGeometry(gate,{depth:4.77,bevelEnabled:true,bevelSegments:1,bevelSize:.32,bevelThickness:.44}),rock[1],0,0,-30.82);
  for(const side of [-1,1]){
    for(let j=0;j<31;j++){
      const x=side*(7.09+random()*7.36),y=random()*7.37,z=-25.67-random()*5.2;
      stone(x,y,z,1.23+random(),.93+random(),2+random(),rock[j%5]);
    }
    for(let i=0;i<7;i++){
      const x=side*(7+random()*5.9),z=-26-random()*4.2;
      stone(x,7.64,z,2.5,1.16,2.4,'#254b4d');
      pine(x,8.21,z,.9+random()*2);
    }
    const x=side*5;
    rod(x,6.376,-25.41,.109,2.244,red);
    box(x,7.241,-25.41,.352,.14,.36,sand);
    rod(x,7.68,-25.41,.249,.622,light);
    box(x,8.032,-25.41,.642,.1,.64,ink);
  }
  for(let i=0;i<19;i++){
    const x=(i-9)*.711,y=6.344+random()*.93;
    stone(x,y,-25.93,1.05,.88+random()*.4,1.15,rock[i%5]);
    stone(x,7.289,-26.67,1.616,.63+random()*.49,1.89,'#255353');
  }
  const yAt=x=>5.69+.051*x*x;
  cable(Array.from({length:11},(_,i)=>[i-5,yAt(i-5),-24.49]),.066,'#c8915d');
  for(let i=-6;i<=6;i++){
    const x=i*.726,y=yAt(x);
    rod(x,y-.123,-24.49,.025,.268,ink);
    rod(x,y-.474,-24.49,.212,.529,i%2?light:k.litRed);
    for(const s of [-1,1])rod(x,y-.474+s*.267,-24.49,.194,.066,ink);
    rod(x,y-.914,-24.49,.042,.252,sand);
  }
}
function harbor(k,light){
  const {fixed,mesh,box,rod,turn}=k;
  const cx=-8.1,cz=-12.66;
  const column=(y,r,h,col)=>rod(cx,y,cz,r,h,col);
  for(const [y,r,h,col] of [[.071,1.89,.38,ink],[3.962,1.257,1.212,red],[5.719,1.947,.23,ink],
    [6.12,1.09,.684,white],[6.901,.75,.983,light],[7.503,1.326,.21,ink],[8.54,.069,1.446,sand]])column(y,r,h,col);
  mesh(fixed,new T.CylinderGeometry(1.023,1.544,5.62,30),white,cx,2.807,cz);
  mesh(fixed,new T.CylinderGeometry(.206,1.368,.646,24),red,cx,7.873,cz);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    rod(cx+1.773*Math.sin(a),6.186,cz+1.773*Math.cos(a),.034,.8,ink);
    if(i%2)rod(cx+.93*Math.sin(a),6.91,cz+.93*Math.cos(a),.046,1.097,ink);
  }
  for(const h of [5.915,6.52])mesh(fixed,new T.TorusGeometry(1.781,.045,5,36),sand,cx,h,cz).rotation.x=turn;
  box(cx,.961,cz+1.502,.976,1.94,.108,'#1e7374');
  box(cx,1.32,cz+1.57,.75,.592,.013,light);
  box(cx,-.774,cz,6.891,1.551,7.901,rock[0]);
  box(-4.69,-.238,-.15,3.544,.491,17.267,'#9e5b3c');
  for(let i=-5;i<=5;i++){
    const z=i*1.562;
    rod(-3.1,-.42,z,.141,2.68,'#81453b');
    rod(-3.1,.902,z,.181,.126,ink);
    if(i%2)rod(-3.1,1.128,z,.121,.341,light);
    if(i<5)k.cable([[-3.1,.715,z],[-3.1,.527,z+.781],[-3.1,.715,z+1.562]],.034,sand);
  }
  k.panel(cx,6.91,cz+.891,7.6,7.6,k.glow('#ffa342',.64));
}
export function buildHarbor(scene){
  const k=createKit(),{mesh,fixed,box,rod,panel,up}=k;
  const light=k.lit('#ffe09a'),green=k.lit('#55ffe1'),random=seeded(671);
  k.litRed=k.lit('#ff6550');
  const glint=new T.MeshBasicMaterial({map:tide(59),color:0xffb060,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const warm=k.glow('#ff7135',.54),cool=k.glow('#3cffed',.54),seaGreen='#24726b';
  const mint=glint.clone();mint.color.set('#43efff');
  const basalt=new T.IcosahedronGeometry(1,0);
  function stone(x,y,z,w,h,d,col){
    const b=mesh(fixed,basalt,col,x,y,z);
    b.scale.set(w,h,d);b.rotation.y=random()*Math.PI;
  }
  function pine(x,y,z,h){
    rod(x,y+h*.32,z,h*.057,h*.746,'#3a2e41');
    for(let i=0;i<3;i++)stone(x+(i-1)*.217*h,y+(.624+(i%2)*.32)*h,z,h*.494,h*.29,h*.529,i%2?'#246058':'#174454');
  }
  harbor(k,light);seaGate(k,stone,pine,light);
  for(const [x,z,w,d,h] of [[16,2,4,17,3],[-17,-2,8,13,3.7],[16,-29,6,7,4.7],[-15,-28,6,7,4],
    [29,-62,8,13,4.71],[-25,-69,8,11,7.41],[-18,-90,5,7,4.2],[33,-88,8,7,3],[-4,29,12,6,2.3]]){
    stone(x,-1.32,z,w*1.63,h*1.03,d*1.66,rock[0]);
    for(let j=0;j<36;j++){
      const u=random()-.5,v=random()-.5;
      const px=x+u*w*2.37,pz=z+v*d*2.33;
      const height=h*(1-.76*Math.hypot(u,v))*(.74+random()*.69);
      stone(px,-1.617,pz,w*.394,height,d*.374,rock[j%5]);
      if(j%4===0)pine(px,height*.72-1.53,pz,1.31+random()*1.8);
    }
    for(let j=0;j<11;j++){
      const px=x-Math.sign(x)*(w*1.239+random()),pz=z+(j-5)*d*.18;
      const h=.854+random()*1.649;
      box(px,h/2-.944,pz,1.67,h+1.36,1.93,j%3?'#bb715f':'#8f5958');
      for(const s of [-1,1]){
        box(px+s*.466,h-.132,pz,1.16,.128,2.13,ink).rotation.z=-s*.5;
        box(px+s*.361,h-.826,pz+1,.51,.432,.085,light);
        box(px-Math.sign(x)*.881,h-.891,pz+s*.41,.087,.431,.46,light);
      }
      panel(px-Math.sign(x)*1.14,-1.704,pz,2.14,8.99,glint,0,up);
      stone(px,-1.511,pz,1.62,.896,1.573,rock[1]);
    }
  }
  for(const side of [-1,1]){
    for(const z of [-16,-23,-35,-45,-58]){
      const x=side*(z===-23?4.89:6.11+random()*1.71),tone=side<0?red:seaGreen;
      for(const [y,r,h,col] of [[-1.542,.54,.38,tone],[-.927,.191,1.061,white],[-.883,.199,.36,tone],[-.36,.22,.135,ink],
        [-.1,.166,.399,side<0?k.litRed:green],[.133,.221,.093,ink]])rod(x,y,z,r,h,col);
      panel(x,-.1,z,1.931,1.931,side<0?warm:cool);
      panel(x,-1.69,z+1.4,2.31,5.93,side<0?glint:mint,0,up);
    }
  }
  for(const [x,z,size] of [[-13,-86,1.04],[16,-79,.73],[-8,-96,.6]]){
    const y=-1.54;
    box(x,y,z,4*size,.582,.836,red);
    rod(x,y+2.674*size,z,.041,5.62*size,ink);
    for(const s of [-1,1]){
      const tri=new T.BufferGeometry();
      tri.setAttribute('position',new T.Float32BufferAttribute([0,5*size,0,0,.65*size,0,s*1.935*size,.65*size,0],3));tri.computeVertexNormals();
      mesh(fixed,tri,new T.MeshLambertMaterial({side:T.DoubleSide,color:s<0?white:sand}),x+.09*s,y,z);
    }
  }
  k.bake(22);scene.add(fixed);
  return distance=>{fixed.position.z=distance;};
}
