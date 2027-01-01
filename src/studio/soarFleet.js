import * as T from 'three';
import { createKit } from './kit.js';
import { seeded } from './coastSky.js';

const {PI,sin,cos}=Math,tau=2*PI;
const garnet='#da4146',peach='#ff8b49',indigo='#2a4783',sea='#179b9d',linen='#fff1cc';
const stains=[garnet,sea,peach,indigo,'#c23583'];
const envelope=[[-1.25,.173],[-1.13,.19],[-.756,.55],[-.41,.845],[0,1],[.349,.966],[.69,.777],[.95,.357],[1.017,0]];

function balloon(k,x,y,z,r,color,flame){
  const {fixed,mesh,rod,box}=k;
  for(let i=0;i<12;i++){
    const panel=envelope.map(([dy,dx])=>new T.Vector2(r*dx,r*dy));
    mesh(fixed,new T.LatheGeometry(panel,2,i*tau/12,tau/12),i%2?linen:color,x,y,z);
  }
  for(const [h,width,paint] of [[.698,.777,linen],[-.461,.816,color],[-.534,.754,'#e5a349'],[-1.229,.193,indigo]]){
    rod(x,y+h*r,z,width*r,r*.067,paint);
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    rod(x+.14*r*cos(a),y-1.407*r,z+.14*r*sin(a),r*.016,.35*r,indigo);
  }
  rod(x,y-1.338*r,z,.085*r,.107*r,flame);
  box(x,y-1.676*r,z,.312*r,.242*r,.312*r,'#874343');
  box(x,y-1.584*r,z,.352*r,.057*r,.352*r,peach);
}

// Leave the chase camera a clear cylinder, including when looking straight
// down from its most distant point. Low islands give altitude a visual scale.
export function regatta(scene){
  const k=createKit(),{fixed,lit,mesh,box,rod}=k;
  const rand=seeded(715),light=lit('#ffd675');
  for(let i=0;i<24;i++){
    const a=tau*i/24+.19,dist=146+rand()*82;
    const r=3+rand()*6;
    if(cos(a)<-.705){rand();continue;}
    balloon(k,sin(a)*dist,17+rand()*51,cos(a)*dist,r,stains[i%5],light);
  }
  for(const [x,y,z,r,i] of [[-45,34,-127,6.4,0],[44,36,-115,5,3],[51,29,-118,2.7,4],
    [91,19,113,6.83,0],[-26,62,37,6.45,4],[17,84,-29,7.1,1],[18,-36,-18,6,2],[-38,-35,20,4,0]]){
    balloon(k,x,y,z,r,stains[i],light);
  }
  const boulder=new T.DodecahedronGeometry(1),cypress=new T.ConeGeometry(1,1,7);
  for(let i=0;i<35;i++){
    const a=i*2.407,dist=i<12?17+rand()*81:158+rand()*63;
    const y=i<12?-37-rand()*14:rand()*40-19;
    const r=3.4+rand()*5.1;
    const x=sin(a)*dist,z=cos(a)*dist;
    if(z<-96&&Math.abs(x)<126)continue;
    mesh(fixed,boulder,'#485275',x,y-r*.739,z).scale.set(r,r*1.155,r);
    rod(x,y,z,r*.821,r*.273,'#8cba54');
    for(let j=0;j<7;j++){
      const size=r*(rand()*.218+.154);
      mesh(fixed,cypress,j%2?'#188080':'#227455',x+r*.602*sin(j),y+size,z+r*.602*cos(j)).scale.set(size*.641,size*2.64,size*.641);
    }
    box(x,y+r*.312,z,r*.52,r*.563,r*.46,linen);
    mesh(fixed,new T.ConeGeometry(r*.462,r*.79,4),stains[i%5],x,y+r*.967,z).rotation.y=PI/4;
    rod(x,y+r*1.311,z,r*.033,r*.46,light);
    if(i%3===0)rod(x,y-r*1.55,z+r*.869,r*.087,r*3.217,'#6acada');
  }
  k.bake(116);
  scene.add(fixed);
  return (_,dusk)=>{light.color.set(dusk>.5?'#ffffcc':'#ffc469');};
}
