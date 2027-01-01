import * as T from 'three';
import { createKit } from './kit.js';
import { enamel,letter } from './coastArt.js';
import { clockY as y,clockZ as z,radius as r } from './portLayout.js';

const {PI,sin,cos}=Math,tau=PI*2;
const brass='#ae4e21',gilt='#ffbf57',bone='#fff3c9',navy='#162142';
const smooth=T.MathUtils.smootherstep;

function clock(c,w,h){
  c.translate(w/2,h/2);
  const field=c.createRadialGradient(0,-80,55,0,0,509);
  field.addColorStop(0,'#317484');field.addColorStop(.6,'#10425d');field.addColorStop(.9,'#151b42');field.addColorStop(1,'#07082a');
  c.fillStyle=field;c.fillRect(-512,-512,1024,1024);
  function ring(x,u,r,l,fill=''){
    c.lineWidth=l;c.beginPath();c.arc(x,u,r,0,tau);c.stroke();
    if(fill){c.fillStyle=fill;c.fill();}
  }
  c.strokeStyle='#f9bd5d';
  for(const radius of [492,474,448,324,311,247,67,45])ring(0,0,radius,radius%2?8:3);
  for(let j=0;j<60;j++){
    const hour=j%5===0;
    c.fillStyle=hour?bone:gilt;
    c.fillRect(hour?-7:-3,-463,hour?14:6,hour?32:14);
    if(hour){
      const a=j*PI/30;
      c.save();
      c.translate(0,-385);
      c.rotate(-a);
      letter(c,String(j/5||12),0,29,86,bone,'serif');
      c.restore();
      ring(0,-287,11,3,'#6ceef7');
      c.beginPath();c.moveTo(-24,-145);c.lineTo(0,-219);c.lineTo(24,-145);c.stroke();
    }else{
      c.fillStyle='#bd8047';c.fillRect(-2,-291,4,10);
    }
    c.rotate(PI/30);
  }
  for(let i=0;i<8;i++){
    c.fillStyle=i%2?'#e98150':'#ffc56c';
    c.beginPath();c.moveTo(-47,-37);c.lineTo(0,i%2?-121:-197);c.lineTo(47,-37);c.fill();
    c.rotate(PI/4);
  }
  for(const s of [-1,1])ring(211*s,0,24,3,s>0?gilt:'#a8eafa');
  c.fillStyle='#120d2c';c.fillRect(-3,-512,6,1024);
}

function pointer(length,width,body){
  const k=createKit();
  k.box(0,length*.367,0,width,length*1.07,.073,body);
  k.box(0,length*.38,.043,width*.42,length*.95,.021,navy);
  k.mesh(k.fixed,new T.OctahedronGeometry(width*1.03),body,0,length*.92,0).scale.set(.88,1.65,.61);
  k.mesh(k.fixed,new T.TorusGeometry(width,.044,8,24),body,0,length*.572,.055);
  k.bake(8);
  return k.fixed;
}

function dial(scene){
  const k=createKit(),print=enamel(1024,1024,clock);
  const halves=[-1,1].map(s=>{
    const geo=new T.CircleGeometry(r+.05,64,-s*PI/2,PI);
    const disc=k.mesh(scene,geo,print,0,y,z-.197);
    return {s,disc};
  });
  const hands=[pointer(2.706,.106,k.lit(bone)),pointer(1.97,.157,k.lit(gilt))];
  const axle=new T.Group();
  for(const [depth,rad,col] of [[.043,.251,brass],[.14,.192,gilt],[.196,.106,navy]]){
    k.rod(0,0,depth,rad,.125,col,axle).rotation.x=PI/2;
  }
  hands.forEach((hand,j)=>{axle.add(hand);hand.position.z=.094*j;});
  axle.position.set(0,y,z-.137);scene.add(axle);
  return t=>{
    const open=smooth(t,.265,.805);
    for(const {s,disc} of halves){
      disc.position.x=s*open*(r+.098);
      disc.visible=open<1;
    }
    const fold=smooth(t,.145,.301);
    axle.visible=fold<1;
    axle.scale.setScalar(1-fold);
    hands[0].rotation.z=-1.063-(tau-1.063)*smooth(t,0,.216);
    hands[1].rotation.z=1.011*(1-smooth(t,0,.216));
  };
}

function casing(k,lights){
  const {box,mesh,fixed,rod,cable}=k;
  // A real recess means the shutters can disappear behind the masonry.
  const wall=new T.Shape();
  wall.moveTo(-4.506,-y);wall.lineTo(4.506,-y);wall.lineTo(4.506,8.467-y);
  wall.lineTo(-4.506,8.467-y);wall.closePath();
  const hole=new T.Path();hole.absarc(0,0,r-.039,0,tau,true);wall.holes.push(hole);
  mesh(fixed,new T.ExtrudeGeometry(wall,{depth:.167,bevelEnabled:false,curveSegments:60}),'#ac4632',0,y,z-.171);
  const layer=(radius,width,depth,col)=>mesh(fixed,new T.TorusGeometry(radius,width,8,108),col,0,y,z+depth);
  layer(r-.021,.107,.01,brass);
  layer(r+.066,.071,.101,gilt);
  layer(r+.237,.172,.024,navy);
  layer(r+.434,.065,.067,gilt);
  const halo=k.glow('#ffb449',.52);
  const bulb=new T.SphereGeometry(.073,8,6);
  for(let i=0;i<60;i++){
    const a=i*tau/60,x=cos(a)*(r+.236),h=y+sin(a)*(r+.236);
    mesh(fixed,bulb,lights[i%3],x,h,z+.184);
    k.panel(x,h,z+.291,.693,.693,halo);
    if(i%5===0)mesh(fixed,new T.OctahedronGeometry(.114),gilt,x*1.003,y+(h-y)*1.003,z+.153);
  }
  for(const s of [-1,1]){
    const x=4.182*s;
    for(const [w,d,c] of [[.431,.173,brass],[.303,.213,gilt],[.172,.261,'#ed833b']])box(x,4.177,z,w,8.354,d,c);
    for(const h of [.313,.674,1.121,6.746,7.247,7.664,8.119])box(x,h,z,.593,.132,.447,bone);
    for(const h of [.558,7.064])mesh(fixed,new T.OctahedronGeometry(.223),gilt,3.28*s,h,z+.093).scale.set(1,1.694,1);
    for(const h of [1.344,6.24]){
      mesh(fixed,new T.TorusGeometry(.267,.053,6,32),gilt,3.457*s,h,z+.093);
      mesh(fixed,new T.SphereGeometry(.132,12,8),lights[0],3.457*s,h,z+.093);
    }
  }
  for(const [h,w,d,c] of [[7.76,8.798,.285,brass],[7.9,9.212,.4,gilt],[8.14,9.431,.511,navy],[8.381,9.799,.681,gilt]]){
    box(0,h,z,w,.231,d,c);
  }
  for(let i=-12;i<=12;i++)box(i*.349,8.132,z+.223,.156,.252,.232,bone);
  cable([[-2.5,8.49,z],[0,9.629,z],[2.5,8.49,z]],.088,gilt);
  rod(0,9.25,z-.072,.057,1.982,gilt);
}
export function buildDial(scene){
  const k=createKit();
  const bulbs=[k.lit(bone),k.lit(bone),k.lit(bone)];
  casing(k,bulbs);k.bake(30);scene.add(k.fixed);
  const slide=dial(scene);
  const warm=new T.Color('#ffd88a'),lit=new T.Color('#fffce7');
  return (t,dusk)=>{
    slide(t);
    bulbs.forEach((b,j)=>b.color.lerpColors(warm,lit,.37+.37*dusk+.24*sin(tau*(t*6+j/3))));
  };
}
