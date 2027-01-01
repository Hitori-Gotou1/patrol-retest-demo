import * as T from 'three';
import { createKit } from './kit.js';
import { seeded } from './coastSky.js';
import { islands } from './soarLayout.js';
import { enamel, letter } from './coastArt.js';

const {PI,sin,cos}=Math,tau=PI*2;
const gold='#f6ae43',cream='#fff1ce',ink='#253256',red='#c63734',wood='#682f35',teal='#167778';
const rock=new T.DodecahedronGeometry(1),bud=new T.IcosahedronGeometry(1,0);
const canopy=new T.IcosahedronGeometry(1,1);

function terrain(k,rand,bloom){
  const {fixed,mesh,rod,box}=k;
  const basalt=['#574474','#6b4a69','#3f4771','#485984'];
  const brush=bloom?['#ef87a2','#fe94ba','#ffdecd','#fa6194']:['#287c57','#88b945','#5aae49','#ffc548'];
  function mound(x,y,z,r){
    const base=mesh(fixed,rock,basalt[3],x,y-r*.52,z);
    base.scale.set(r*.911,r*.84,r*.87);
    for(let j=0;j<29;j++){
      const a=tau*j/29,rx=x+.79*r*cos(a),rz=z+.76*r*sin(a);
      const d=rand()*.5+.49;
      mesh(fixed,rock,basalt[j%4],rx,y-r*.36,rz).scale.set(r*.225,d*r*.79,r*.226);
      mesh(fixed,bud,'#4c8d50',rx,y-r*.076,rz).scale.set(r*.25,r*.2,r*.239);
      for(let t=0;t<3;t++){
        const l=r*(.072+rand()*.296);
        mesh(fixed,bud,j%2?'#248471':'#516839',x+.971*r*cos(a+.03*t),y-r*.165, z+.961*r*sin(a+.03*t)).scale.set(r*.046,l,r*.044);
      }
    }
    rod(x,y-r*.037,z,r*.9,r*.096,bloom?'#8bc764':'#9bbc42');
    for(let i=0;i<92;i++){
      const a=i*2.44,dist=(.73+rand()*.203)*r;
      mesh(fixed,bud,brush[i%4],x+cos(a)*dist,y+r*.048,z+sin(a)*dist)
        .scale.setScalar(r*(.027+rand()*.061));
    }
  }
  function tree(x,y,z,h){
    const twig=(x,y,z,r,t,roll)=>{
      rod(x,y,z,r,t,wood).rotation.z=roll;
    };
    twig(x,y+h*.29,z,h*.058,h*.665,.069);
    for(let j=0;j<6;j++){
      const a=j*2.44;
      const tx=x+h*.24*cos(a),ty=y+h*(.633+.27*rand()),tz=z+h*.22*sin(a);
      twig((x+tx)/2,ty-h*.175,(z+tz)/2,h*.026,h*.42,-cos(a)*.76);
      mesh(fixed,canopy,brush[j%4],tx,ty,tz).scale.set(h*.281,h*.205,h*.257);
      for(let i=0;i<4;i++){
        mesh(fixed,bud,brush[(j+i)%4],tx+h*(rand()-.5)*.489,ty+h*rand()*.168,tz+h*(rand()-.5)*.4)
          .scale.setScalar(h*(.082+rand()*.101));
      }
    }
  }
  mound(0,0,0,23);
  for(const s of [-1,1]){
    mound(26*s,-4.58,-10,10.3);
    tree(25.84*s,-4,-9.3,8.61);
    for(let i=0;i<4;i++)tree((8.77+i*2.59)*s,.42,i%2?-5.21:4.73,4.27+rand()*4.78);
    for(let i=0;i<9;i++){
      const x=s*(8.1+i*1.04);
      rod(x,1.462,9,.082,1.999,cream);
    }
    for(const y of [1.432,2.307])box(12.24*s,y,9,8.61,.145,.157,cream);
  }
  // Strands of bright water pulled apart into spray at the base.
  for(const [x,z,w] of [[-8.8,20.24,2.97],[5.41,21.91,1.53]]){
    for(let i=0;i<17;i++){
      const h=28+rand()*18,u=x+(i-8)*w/12;
      box(u,-h/2+.89,z+rand()*.49,w*.119,h,.4,i%3?'#42cfdc':'#c1ffff')
        .rotation.z=(u-x)*.025;
      mesh(fixed,bud,'#eff7ec',u,.839,z).scale.set(.37,.136,.47);
      mesh(fixed,rock,'#8ddcff',u+rand()-.5,-h/2,z+1.433).scale.set(.06,.78,.09);
    }
  }
  return tree;
}

function mill(k,group,light){
  const {mesh,fixed,box,rod}=k;
  const sails=[];
  function windmill(x,y,z,w){
    mesh(fixed,new T.CylinderGeometry(3.27*w,5.04*w,15.8*w,16),cream,x,y+7.9*w,z);
    for(const [r,h,u,col] of [[5.16,.43,1,teal],[4.81,.61,3.92,red],[4.38,.39,8.2,wood],[3.62,.41,15.8,red]]){
      rod(x,y+u*w,z,r*w,w*h,col);
    }
    for(let i=0;i<10;i++){
      const a=i*tau/10,px=x+sin(a)*4.34*w,pz=z+cos(a)*4.34*w;
      box(px,y+6.35*w,pz,1.01*w,1.69*w,.24*w,ink,a);
      box(px,y+6.37*w,pz,.692*w,1.237*w,.269*w,light,a);
    }
    mesh(fixed,new T.ConeGeometry(4.47*w,6.29*w,16),red,x,y+18.97*w,z);
    rod(x,y+22.24*w,z,.114*w,3.63*w,gold);
    box(x+.852*w,y+23.48*w,z,1.66*w,.73*w,.15*w,teal);
    const rotor=createKit();
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      function blade(q,r,d,h,col,b=.035){
        rotor.box(q*cos(a)-r*sin(a),q*sin(a)+r*cos(a),b,d,h,.15,col).rotation.z=a;
      }
      blade(0,5.326,.395,10.786,wood);
      blade(1.157,6.712,1.951,7.744,cream,-.125);
      for(let j=0;j<7;j++)blade(1.13,3+j*1.229,2.143,.111,gold,.048);
      blade(1.102,9.578,1.942,.682,red,.114);
      blade(2.124,6.6,.157,7.881,wood);
    }
    rotor.rod(0,0,.37,1.26,1.179,red).rotation.x=PI/2;
    rotor.rod(0,0,1.05,.777,.39,gold).rotation.x=PI/2;
    rotor.bake(28);
    const arm=rotor.fixed;
    arm.position.set(x,y+14.27*w,z+5.61*w);
    arm.scale.setScalar(w);group.add(arm);
    sails.push(arm);
  }
  windmill(1,0,2,1.18);windmill(-29,-4,-7,.731);
  for(let i=0;i<64;i++){
    const x=-11.2+i*.352,z=11.42+2.152*sin(i*1.38),y=2.151+cos(i*1.53)*.63;
    rod(x,y*.5,z,.034,y,'#368451');
    mesh(fixed,bud,i%3?'#ffb013':'#ffe175',x,y,z).scale.set(.423,.423,.184);
    mesh(fixed,bud,wood,x,y,z+.157).scale.set(.194,.197,.082);
  }
  return (p,dial,t)=>{
    sails.forEach((arm,i)=>{arm.rotation.z=.627+i+p.beat+dial*.838+tau*t;});
  };
}

function dial(c,w,h){
  c.fillStyle='#103554';c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  for(const r of [249,232,209,141,130]){
    c.lineWidth=r===249?11:3;c.strokeStyle='#ffb742';c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  for(let j=0;j<60;j++){
    c.fillStyle=cream;c.fillRect(-2,-244,4,j%5?14:28);
    if(j%5===0)letter(c,String(j/5||12),0,-154,47,cream,'serif');
    c.rotate(PI/30);
  }
  letter(c,'✦',0,61,173,gold);
}
function port(k,group,light){
  const {fixed,box,rod,mesh}=k;
  for(const s of [-1,1]){
    const x=9*s;
    box(x,6,-2,6.18,12,7.4,'#c87554');
    mesh(fixed,new T.ConeGeometry(5.71,8,4),teal,x,15.44,-2).rotation.y=PI/4;
    for(let j=0;j<3;j++){
      box(x,3.624+j*3.71,-2,6.652,.514,7.72,cream);
      for(let i=-1;i<=1;i++)box(x+1.76*i,2.26+j*3.71,1.719,1.06,2.1,.21,light);
    }
    rod(x,19.706,-2,.101,3.799,gold);
    box(x+.78,21.221,-2,1.634,.806,.186,red);
  }
  box(0,11.512,0,11.99,23.021,10.88,'#cf7956');
  for(const y of [3,10.5,23.17])box(0,y,0,13.12,.595,11.826,cream);
  for(const s of [-1,1]){
    box(s*5.973,12,5.338,.81,24.553,.821,gold);
    box(1.692*s,6.723,5.512,1.833,5.44,.216,ink);
    for(let i=0;i<4;i++)box(1.692*s,4.916+1.21*i,5.656,1.497,.792,.221,light);
  }
  mesh(fixed,new T.ConeGeometry(9.037,8.364,4),teal,0,27.636,0).rotation.y=PI/4;
  rod(0,32.12,0,.228,6.461,gold);
  mesh(fixed,bud,light,0,34.83,0).scale.setScalar(1.059);
  rod(0,16.97,5.88,5.68,.942,gold).rotation.x=PI/2;
  mesh(fixed,new T.CircleGeometry(5.38,48),enamel(512,512,dial),0,16.97,6.377);
  const long=box(0,0,0,.348,5.71,.212,cream,0,group);
  const short=box(0,0,0,.422,3.79,.261,red,0,group);
  for(let j=0;j<6;j++){
    const x=4*j-10;
    box(x,2.7,11,3.92,5.46,3.68,j%2?cream:'#cb794b');
    mesh(fixed,new T.ConeGeometry(3.124,2.859,4),j%2?red:teal,x,6.612,11).rotation.y=PI/4;
    for(const a of [-1,1])box(x+a,3,12.91,1.05,1.71,.217,light);
  }
  return (p,dial,t)=>{
    for(const [hand,a,len,z] of [[long,-.81-2.33*dial-tau*t,2.061,6.719],[short,1.162-.542*dial,1.276,6.966]]){
      hand.rotation.z=a;hand.position.set(-sin(a)*len,16.97+cos(a)*len,z);
    }
  };
}

function shrine(k,tree,light){
  const {box,rod,mesh,fixed,cable}=k;
  tree(0,.58,-4.37,24);
  tree(-11.37,.32,2.38,13.138);
  for(const s of [-1,1]){
    for(const [r,h,y,tint] of [[1.017,12.9,6.78,red],[1.254,2.2,1.32,ink],[1.169,.537,2.67,gold],[1.352,.623,13.083,ink]]){
      rod(6.18*s,y,9.62,r,h,tint);
    }
    rod(9.9*s,4.01,12.62,.282,7.9,ink);
    box(s*9.9,7.31,12.62,2.31,2.64,2.31,light);
    mesh(fixed,new T.ConeGeometry(2.519,1.56,4),ink,s*9.9,9.412,12.62).rotation.y=PI/4;
    for(let i=0;i<4;i++)rod(s*6.18,7.42,11+i*2.21,.498,3.137,red);
  }
  box(0,10.516,9.62,18.325,.921,1.128,red);
  for(const [y,r,col] of [[13.49,.65,red],[14.43,.481,ink]]){
    cable([[-10.8,y+1.49,9.62],[-6,y,9.62],[0,y-.28,9.62],[6,y,9.62],[10.8,y+1.49,9.62]],r,col);
  }
  box(0,11.694,9.62,1.55,3.33,1.72,red);
  box(0,11.86,10.58,1.726,2.655,.33,gold);
  cable([[-6,10,9.74],[0,8.517,9.74],[6,10,9.74]],.121,gold);
  for(let i=-4;i<=4;i++){
    const x=i*1.175;
    const y=7.739+x*x*.044;
    box(x,y,9.794,.446,1.444,.089,cream).rotation.z=.13;
  }
  return ()=>{};
}

export function buildHavens(scene){
  const rand=seeded(3239),off=[14,-15,14];
  const sets=islands.map(({id,bit,yaw,alt},i)=>{
    const k=createKit(),pivot=new T.Group(),group=new T.Group();
    pivot.rotation.y=yaw;
    group.position.set(off[i],alt-8.1,-136);
    scene.add(pivot);pivot.add(group);
    const tree=terrain(k,rand,id==='bloom');
    const light=k.lit('#f1b049');
    const run=id==='mill'?mill(k,group,light):id==='clock'?port(k,group,light):shrine(k,tree,light);
    k.bake(65);group.add(k.fixed);
    return (p,t,struck,u,again)=>{
      const lit=Number(!!(p.rings&bit)),progress=struck===id?u:1;
      light.color.set(lit?'#fff5b8':t>.6?'#e97936':'#663339');
      // A replay starts from the illuminated position. Only the first
      // strike advances the clock hands and vanes to their new offset.
      run(p,lit*(again?1:progress),progress);
    };
  });
  return (...args)=>sets.forEach(set=>set(...args));
}
