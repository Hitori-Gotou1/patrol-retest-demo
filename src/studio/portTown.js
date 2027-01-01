import * as T from 'three';
import { seeded } from './coastSky.js';
import { enamel,letter } from './coastArt.js';

const {PI,sin}=Math,tau=2*PI;
export const gold='#e59b39',cream='#ffdfad',navy='#172344',teal='#136273',brick='#b3493b',wood='#6e332a';

function promenade(c,w,h){
  const rnd=seeded(455);
  c.fillStyle='#734855';c.fillRect(0,0,w,h);
  for(let j=0;j<44;j++){
    for(let i=-1;i<22;i++){
      const x=(i+(j%2)*.5)*w/22,y=j*h/44;
      c.fillStyle=['#cd866c','#dd9170','#e89e76','#db956d','#e29b7d'][Math.floor(rnd()*5)];
      c.beginPath();c.roundRect(x+1.6,y+1.6,w/22-3.2,h/44-3.2,4);c.fill();
      c.fillStyle='#ffe6c997';c.fillRect(x+6,y+2,w/22-12,2);
    }
  }
  for(const x of [w*.207,w*.793]){
    c.fillStyle=wood;c.fillRect(x-16,0,32,h);
    for(let i=0;i<90;i++){
      c.fillStyle=i%2?cream:navy;c.fillRect(x-11,i*h/90+2,22,14);
    }
  }
  c.translate(w/2,h*.503);
  function circle(r,width,color,fill){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    c.stroke();
  }
  circle(314,4,wood,'#b45343');circle(301,4,cream);circle(279,22,navy);
  circle(259,7,gold,'#377983');circle(233,4,cream);
  for(let j=0;j<64;j++){
    c.fillStyle=j%4?'#d97151':cream;c.fillRect(-3,272,7,14);
    if(j%4===0){
      for(let i=0;i<2;i++){
        c.fillStyle=i?'#da704a':cream;c.beginPath();c.moveTo(0,0);
        c.lineTo(0,j%8?174:222);c.lineTo(i?43:-43,98);c.fill();
      }
    }
    c.rotate(tau/64);
  }
  circle(79,6,gold,navy);
  letter(c,'✦',0,39,116,cream,'serif');
  for(let n=0;n<49733;n++){
    c.fillStyle=n%2?'#ffe69844':'#46162e30';
    c.fillRect(w*(rnd()-.5),h*(rnd()-.5),rnd()*5,2);
  }
}

function spire(k,x,z,width,base,h){
  const {mesh,fixed,rod}=k;
  const peak=(w,t,y,ink)=>{
    const roof=mesh(fixed,new T.CylinderGeometry(.029,w*.7071,t,4),ink,x,y+t/2,z);
    roof.rotation.y=PI/4;
  };
  peak(width,h,base,teal);
  for(let i=0;i<8;i++){
    const ratio=i*.112;
    peak(width*(1.025-ratio),h*(1-ratio)*.983,base+ratio*h,i%2?'#28828a':'#1a707f');
  }
  for(const a of [-1,1]){
    for(const b of [-1,1]){
      const dx=a*width*.514,dz=b*width*.514;
      k.cable([[x+dx,base,z+dz],[x+dx*.5,base+.5*h,z+dz*.5],[x,base+h,z]],.053,gold);
    }
  }
  rod(x,base+h+.376,z,.052,1.805,gold);
  mesh(fixed,new T.OctahedronGeometry(.249),gold,x,base+h+.432,z).scale.y=1.4;
  k.box(x+.44,base+h+1.01,z,.876,.391,.043,brick);
  k.box(x+.44,base+h+1.01,z+.036,.651,.057,.021,cream);
}

function towers(k,windows){
  const {box,rod,mesh,fixed,panel}=k;
  box(0,8.775,-9.48,8.997,1.233,6.202,brick);
  spire(k,0,-10.994,9.665,8.501,6.523);
  for(const s of [-1,1]){
    const x=s*6.256;
    box(x,3.258,-8.84,3.598,6.716,5.487,'#de7249');
    box(s*4.366,3.44,-8.64,.49,8.379,3.802,wood);
    for(const y of [.301,2.89,5.041,6.508,6.756]){
      box(x,y,-8.842,3.733,.189,5.634,cream);
      box(x,y-.144,-8.842,3.756,.093,5.666,brick);
    }
    for(const h of [1.545,3.904,5.734]){
      for(const j of [-1,0,1]){
        const a=x+.931*j;
        box(a,h,-6.105,.674,1.094,.127,navy);
        box(a,h,-6.034,.497,.962,.048,windows);
        box(a,h,-5.986,.052,1.118,.044,wood);
        box(a,h+.154,-5.986,.564,.064,.044,wood);
        box(a,h-.564,-5.99,.78,.083,.389,cream);
      }
    }
    spire(k,x,-7.972,3.995,6.909,3.487);
    for(let i=0;i<6;i++){
      const a=s*(8.868+i*3.327),h=6.581+2.989*sin(i*11.72+s);
      box(a,h*.5-2,-15,3.284,h+4,6.82,i%2?cream:brick);
      for(const j of [-1,0,1])for(let l=0;l<4;l++)box(a+.966*j,h-1.1-l*2.317,-11.556,.501,1.07,.132,windows);
      spire(k,a,-14.753,3.556,h,2.84);
    }
  }
  // The crest sits in front of the roof, not on the moving clock leaves.
  const crest=enamel(384,384,c=>{
    for(const [r,col] of [[192,wood],[185,gold],[166,navy],[143,cream],[137,teal]]){
      c.fillStyle=col;c.beginPath();c.arc(192,192,r,0,tau);c.fill();
    }
    letter(c,'✦',192,269,245,'#ffec9b');
  });
  mesh(fixed,new T.CircleGeometry(.618,40),crest,0,8.907,-6.068);
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const feather=mesh(fixed,new T.SphereGeometry(.142,10,8),gold,1.103*s,9.014-i*.166,-6.074);
      feather.scale.x=5.6-i;feather.rotation.z=s*(.329-i*.114);
    }
  }
  rod(0,9.333,-6.377,.037,1.284,gold);
  panel(0,.013,-5.739,9,1.52,k.glow('#feb944',.395),0,k.up);
}

export function town(k,windows){
  k.panel(0,0,1.08,18,18,enamel(1536,1536,promenade),0,k.up);
  k.box(0,-.44,1.08,18,.871,18,wood);
  k.shadow(0,.003,-6.285,18,3.89);
  for(const s of [-1,1])k.shadow(6.141*s,.003,.602,6.64,19.29);
  towers(k,windows);
}
