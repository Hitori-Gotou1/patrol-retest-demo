import * as T from 'three';
import { enamel } from './coastArt.js';
import { createKit } from './kit.js';
import { seeded } from './coastSky.js';
import { sets,createRoll } from './portLayout.js';

const {PI,cos,sin}=Math,tau=PI*2;
const gilt='#f9bf65',rust='#9b4526',wine='#701338',ink='#191535';
const wide=18;

function painting(index){
  const rand=seeded(382+index);
  return enamel(1536,1024,(c,w,h)=>{
    const street=index===1,hill=index===2;
    const paint=hill?['#5f4aa8','#ff8597','#fbd18f']:street?
      ['#192550','#df4574','#ffb143']:['#08092f','#28236b','#41aacd'];
    const g=c.createLinearGradient(0,44,0,660);
    g.addColorStop(0,paint[0]);g.addColorStop(.65,paint[1]);g.addColorStop(1,paint[2]);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    function spot(x,y,r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    }
    const x=street?969:596;
    const moon=c.createRadialGradient(x,347,20,x,347,171);
    moon.addColorStop(0,'#fff583');moon.addColorStop(1,'#ff956400');
    spot(x,347,171,moon);spot(x,347,hill?59:76,'#fff6c3');
    for(let j=0;j<261;j++){
      const x=rand()*w,y=rand()*573,r=rand()*4;
      spot(x,y,r,'#ffefcd');
      if(j%6===0){
        c.fillRect(x-9,y-1,18,2);c.fillRect(x-1,y-14,2,28);
      }
    }
    for(let i=0;i<3;i++){
      const color=['#6355a2','#333264','#121334'][i];
      for(let x=0;x<w;x+=32){
        const y=564+104*i+61*sin(i*3+x/86)-rand()*79;
        if(hill){
          spot(x,600+74*i+60*cos(x/107),104,color);
          for(let j=0;j<8;j++)spot(x+rand()*47,y+rand()*70,rand()*43+10,['#fad9d0','#ee6c96','#9f4872'][i]);
          c.fillStyle=color;c.fillRect(x,680+93*i,32,h);
        }else{
          const top=y-Math.floor(rand()*5)*22;
          c.fillStyle=color;c.fillRect(x,top,33,h);
          c.fillRect(x+4,top-16,20,42);
          c.fillRect(x+7,top-37,2,41);
          for(let j=0;j<15;j++){
            c.fillStyle=rand()>.6?'#ffec9e':'#a5fbfc6b';
            if(rand()>.5)c.fillRect(x+6,top+9+j*20,6,8);
            if(rand()>.5)c.fillRect(x+18,top+9+j*20,6,8);
          }
        }
      }
    }
    if(street){
      c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=3;
      for(let i=0;i<7;i++){
        const x=70+236*i,y=259+i*24;
        c.fillRect(x-5,y,10,600);c.fillRect(x-42,y+26,84,6);
        for(let j=0;j<4;j++){
          c.beginPath();c.moveTo(x,y+13*j);
          c.quadraticCurveTo(x+115,y+89+19*j,x+236,y+24+13*j);c.stroke();
        }
      }
    }else if(!hill){
      c.save();c.translate(766,332);c.rotate(-.149);
      c.fillStyle=ink;c.fillRect(-803,0,1606,9);
      for(let i=-9;i<=9;i++){
        const x=i*77;
        c.fillStyle=ink;c.fillRect(x,0,6,401);
        c.fillRect(x,-42,74,36);c.fillRect(x+5,-49,50,14);
        c.fillStyle='#ffe5a0';
        for(let j=0;j<4;j++)c.fillRect(x+6+17*j,-37,12,16);
        c.fillStyle='#a2def7';c.fillRect(x,-18,74,4);
      }
      c.restore();
    }else{
      for(let i=0;i<180;i++){
        c.fillStyle='#fff1e0';c.beginPath();
        c.ellipse(rand()*w,205+rand()*493,5,10,rand()*PI,0,tau);c.fill();
      }
    }
  });
}

function gear(parent,x,y,z,r,teeth){
  const k=createKit();
  for(const [radius,w,col] of [[.13,.05,gilt],[.388,.026,rust],[.806,.086,gilt],[.894,.027,rust]]){
    k.mesh(k.fixed,new T.TorusGeometry(radius,w,6,48),col,0,0,0);
  }
  for(let j=0;j<teeth;j++){
    const a=j*tau/teeth;
    k.box(.937*sin(a),.937*cos(a),0,2.78/teeth,.198,.108,gilt).rotation.z=-a;
  }
  for(let j=0;j<3;j++)k.box(0,0,-.04,.089,1.59,.094,rust).rotation.z=PI*j/3;
  k.bake(5);k.fixed.position.set(x,y,z);k.fixed.scale.setScalar(r);parent.add(k.fixed);
  return k.fixed;
}

function drapes(scene){
  const k=createKit(),{mesh,fixed,box,rod}=k;
  const gem=k.lit('#fcde69');
  for(const s of [-1,1]){
    box(s*4.69,4,-8.61,.37,10,4.61,wine);
    for(let i=0;i<8;i++){
      const x=s*(3.132+i*.211);
      const fabric=mesh(fixed,new T.SphereGeometry(1,12,16),i%2?'#ce2049':wine,x,6.48,-8.763);
      fabric.scale.set(.524,4.2,.422);fabric.rotation.z=.197*s;
      rod(x,1.93,-8.011,.23,4.14,i%2?wine:'#ac1944');
    }
    for(let j=0;j<3;j++){
      const x=s*(.4+j*.751),y=7.63-.472*j;
      const len=1.394+j*.215;
      rod(x,y+len*.5,-9.11,.015,len,gilt);
      for(let m=0;m<2;m++){
        const star=mesh(fixed,new T.OctahedronGeometry(.216),gem,x,y,-9.11);
        star.scale.set(.41,1.43,.54);star.rotation.z=PI*.5*m;
      }
    }
    for(let j=0;j<8;j++){
      const y=1.98+j*.226,x=s*(3.32+j*.124);
      rod(x,y/2,-8.74,.067,y,gilt);
      rod(x,y,-8.74,.083,.092,rust);
    }
  }
  for(let j=-2;j<=2;j++){
    const x=1.369*j;
    for(const [y,col] of [[8.45,gilt],[8.53,wine]]){
      mesh(fixed,new T.SphereGeometry(1,16,12),col,x,y,-8.09).scale.set(.964,.784,.28);
    }
  }
  box(0,-.029,-8,10,.211,6,ink);
  box(0,.374,-7.77,8,.522,2.71,wine);
  for(const y of [.314,.579])box(0,y,-6.413,8,.041,.079,gilt);
  k.bake(12);scene.add(fixed);
}

export function buildScenery(scene){
  drapes(scene);
  const gears=[gear(scene,0,3.19,-8.926,1.82,28),gear(scene,-2.76,2.56,-9.05,1.039,16),
    gear(scene,2.76,2.56,-9.05,1.039,16)];
  const drops=sets.map((_,i)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(wide,10.1),painting(i));
    plane.position.set(0,5.02,-10.27);scene.add(plane);
    return plane;
  });
  const roll=createRoll();
  return {
    choose:roll.choose,
    animate(now,t){
      const turning=roll.advance(now);
      drops.forEach((drop,i)=>{
        const offset=roll.offset(i);
        drop.visible=Math.abs(offset)<1;
        drop.position.x=wide*offset;
      });
      gears.forEach((g,i)=>{g.rotation.z=(i?-1.75:1)*t*tau;});
      return turning;
    }
  };
}
