import * as T from 'three';
import { enamel,letter } from './coastArt.js';
import { seeded } from './coastSky.js';
import { gold, cream, brick, navy, teal, wood } from './portTown.js';

const {PI,sin,cos}=Math;
const bush=new T.IcosahedronGeometry(1,0);
function planters(k,s){
  const rand=seeded(183+s),{mesh,fixed,box,rod,shadow}=k;
  for(const z of [6.58,-5.113]){
    const x=s*5.747;
    box(x,.252,z,1.159,.502,1.449,brick);
    for(const h of [.104,.48])box(x,h,z,1.207,.143,1.53,cream);
    rod(x,1.478,z,.156,2.131,wood);
    shadow(x,.018,z,3.756,2.98);
    for(let j=0;j<37;j++){
      const a=rand()*PI*2;
      const w=.341+rand()*.581;
      const y=rand()*1.227;
      mesh(fixed,bush,['#4d9244','#7fab36','#2e6746','#307060'][j%4],
        x+w*cos(a),2.91+y,z+w*sin(a)).scale.set(.34+rand()*.677,.41+rand()*.437,.48+rand()*.53);
    }
    for(let j=0;j<50;j++){
      const dx=x+rand()*1.135-.562,dz=z+rand()*1.259-.627;
      const y=.512+rand()*.22;
      mesh(fixed,bush,'#32843f',dx,y,dz).scale.set(.137,.251,.11);
      mesh(fixed,bush,['#ff7361','#ffe1ad','#ffab35','#ff4071'][j%4],dx,y+.161,dz).scale.set(.111,.131,.115);
    }
  }
}

function lamp(k,x,z,burn,haze,ground){
  const {rod,mesh,fixed,panel,shadow}=k;
  rod(x,1.323,z,.066,2.65,navy);
  for(const [h,r,d,col] of [[.097,.21,.194,navy],[.318,.138,.302,teal],[.513,.128,.077,gold],[2.476,.129,.103,gold],[2.571,.214,.102,navy],[3.244,.321,.087,navy],[3.309,.3,.061,gold],[3.596,.066,.261,gold]]){
    rod(x,h,z,r,d,col);
  }
  shadow(x,.01,z,1.378,1.27);
  mesh(fixed,new T.CylinderGeometry(.246,.151,.6,6),burn,x,2.916,z);
  mesh(fixed,new T.ConeGeometry(.37,.286,6),navy,x,3.456,z);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    k.cable([[x+.169*sin(a),2.596,z+.169*cos(a)],[x+.253*sin(a),3.211,z+.253*cos(a)]],.019,navy);
  }
  for(const s of [-1,1]){
    panel(x,2.924,z+s*.32,2.33,2.33,haze,s<0?PI:0);
    panel(x+s*.32,2.924,z,2.33,2.33,haze,s*PI/2);
  }
  panel(x,.014,z,5.79,5.79,ground,0,k.up);
}

export function quay(k){
  const {mesh,box,fixed,rod,cable,lit,panel}=k;
  const burn=lit('#fff3a6'),haze=k.glow('#ffad4a',.447),ground=k.glow('#ff9832',.6);
  const pearl=new T.SphereGeometry(.066,8,6);
  const ticket=enamel(512,192,(c,w,h)=>{
    c.fillStyle='#133a56';c.fillRect(0,0,w,h);
    c.strokeStyle='#ffcc78';c.lineWidth=6;c.strokeRect(11,11,w-22,h-22);
    letter(c,'鲸　渡　口',256,104,72,'#fff4d1','serif');
    letter(c,'W H A L E   •   P I E R',256,151,27,'#8bf3ed');
  });
  for(const s of [-1,1]){
    lamp(k,s*4.62,5.68,burn,haze,ground);
    lamp(k,s*4.55,-4.45,burn,haze,ground);
    planters(k,s);
    for(let j=0;j<6;j++){
      const x=s*(1.894+j*1.195);
      rod(x,.603,8.204,.104,1.217,teal);
      rod(x,1.192,8.204,.143,.118,gold);
      mesh(fixed,pearl,burn,x,1.321,8.204).scale.setScalar(1.433);
      if(j===5)continue;
      for(const h of [.614,1.083])cable([[x,h,8.204],[x+.604*s,h-.194,8.204],[x+1.195*s,h,8.204]],.035,navy);
    }
    for(const z of [8.788,10.967,13.126]){
      rod(1.504*s,.638,z,.148,1.237,wood);
      for(const y of [.929,1.146])rod(s*1.504,y,z,.167,.056,gold);
      if(z<13)cable([[s*1.504,1.1,z],[s*1.511,.87,z+1.06],[s*1.504,1.1,z+2.16]],.039,wood);
    }
    cable([[s*5.92,5.91,-4.731],[s*4.32,4.417,1.16],[s*5.828,5.567,6.437]],.023,navy);
    for(let i=0;i<18;i++){
      const t=i/17;
      const x=s*(4.32+6.4*(t-.5)**2),y=4.339+5.48*(t-.5)**2-.347*(t-.5);
      mesh(fixed,pearl,burn,x,y,-4.731+t*11.168).scale.setScalar(1.369);
      if(i%2===1){
        const flag=mesh(fixed,new T.ConeGeometry(.303,.566,4),[brick,teal,cream,gold][(i>>1)%4],x,y-.346,-4.731+t*11.168);
        flag.rotation.z=PI+s*.31;flag.scale.x=.1;
      }
    }
  }
  for(let i=0;i<24;i++)box(0,-.084,8.425+i*.207,3.31,.186,.197,i%3?'#964d39':'#ad6841');
  box(0,.873,8.84,1.783,.659,.124,wood);
  panel(0,.873,8.772,1.711,.621,ticket,PI);
  for(const s of [-1,1])rod(.653*s,.45,8.84,.063,.937,teal);
  return t=>{
    haze.opacity=.082+.748*t;ground.opacity=.064+.805*t;
    burn.color.setRGB(1,.581+.25*t,.184+.294*t);
  };
}
