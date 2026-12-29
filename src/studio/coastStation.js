import * as T from 'three';
import { createKit } from './kit.js';
import { print } from './prints.js';
import { seeded } from './coastSky.js';
import { cream, blue, letter, enamel, stationName, dial } from './coastArt.js';

const iron='#2d3751',old='#677596',wood='#833e39',butter='#ffc67f';
function platform(c,w,h){
  const rand=seeded(219);
  for(let i=0;i<11;i++)for(let j=0;j<22;j++){
    const x=i*w/11,y=j*h/22;
    c.fillStyle=['#ba8f80','#c29686','#c69b88','#bc9188'][Math.floor(4*rand())];
    c.fillRect(x,y,96,96);
    c.fillStyle='#f7cf9e';c.fillRect(x,y,92,1.6);
    c.fillStyle='#78596d';c.fillRect(x,y,1,93);c.fillRect(x,y,92,1);
  }
  for(let i=0;i<60000;i++){
    c.fillStyle=i%2?'#583b511c':'#fff1d727';c.fillRect(rand()*w,rand()*h,4*rand(),2+rand());
  }
  c.fillStyle='#ffe1ac';c.fillRect(20,0,13,h);
  for(let i=0;i<46;i++){
    const y=i*h/46;
    c.fillStyle='#d67336';c.fillRect(111,y,72,42);
    c.fillStyle='#ffbc49';c.fillRect(112,y,69,40);
    for(let k=0;k<5;k++){
      const x=118+k*13;
      c.fillStyle='#cb7439';c.fillRect(x,y+3,8,35);
      c.fillStyle='#ffe277';c.fillRect(x+2,y+3,6,33);
    }
    c.fillStyle='#efd2aa';c.fillRect(53,y+1,11,32);
    c.fillStyle='#774259';c.fillRect(67,y+1,10,32);
  }
  // Long diagonal shadows from the railings, and pools of light beneath lamps.
  c.transform(1,-.31,0,1,0,0);
  c.fillStyle='#35265249';
  for(const x of [425,614,837])c.fillRect(x,0,9,h*2);
  for(let i=0;i<19;i++)c.fillRect(425,i*130,578,12);
  c.fillStyle='#47416b46';
  for(let j=0;j<2;j++)c.fillRect(0,177+j*1557,w,472);
}
function shrubs(kit){
  const {mesh,box,fixed,shadow}=kit;
  const r=seeded(121);
  const leaves=new T.IcosahedronGeometry(1,0);
  for(const [x,z,len] of [[2.91,4.24,1.95],[2.92,.47,2.66],[2.93,9.68,2.44],[2.8,-8.86,3.07],[1.54,3.17,1.44]]){
    const side=z===3.17;
    const planter=(y,w,h,d,col)=>box(x,y,z,side?d:w,h,side?w:d,col);
    shadow(x,0,z,side?len*2:1.55,side?1.28:len*2);
    planter(.161,.564,.322,len,'#934646');
    planter(.309,.626,.08,len+.05,'#ec955d');
    planter(.36,.555,.04,len-.05,'#442b3a');
    for(let i=0;i<len*23;i++){
      const a=(r()-.5)*.42,b=(r()-.5)*(len-.11);
      const px=x+(side?b:a),pz=z+(side?a:b),py=.42+r()*.19;
      const m=mesh(fixed,leaves,r()>.5?'#267471':'#184854',px,py-.04,pz);
      m.scale.set(.185,.17,.147);
      if(i%2)continue;
      const hue=Math.floor(r()*3);
      for(let k=0;k<6;k++){
        const p=k*2.39,s=k===5?0:.078;
        const fl=mesh(fixed,leaves,(k===5?['#ffa5bd','#88cffe','#ddb4ff']:['#d75f94','#6078c4','#9954ac'])[hue],
          px+Math.sin(p)*s,py+(s?.107:.167),pz+Math.cos(p)*s);
        fl.scale.setScalar(.048+r()*.048);
      }
    }
  }
}
export function buildStation(scene){
  const kit=createKit(),{box,rod,mesh,fixed,turn,up,panel,lit,glow,shadow}=kit;
  const deck=new T.MeshLambertMaterial({map:print(1024,2048,platform)});
  box(.418,-.705,0,5.963,1.4,22.1,old);
  panel(.418,.001,0,5.962,22.1,deck,0,up);
  for(let i=-11;i<=11;i++){
    box(3.317,.057,i,.146,.12,.986,cream);
    if(i%2===0||Math.abs(i)===11){
      box(3.299,.526,i,.072,1.025,.085,iron);
      box(3.299,.114,i,.138,.203,.13,old);
      box(3.299,1.026,i,.111,.059,.117,butter);
    }
  }
  for(const y of [.319,.645,.968])box(3.3,y,0,.057,.045,22,old);
  for(const z of [-10.943,10.943]){
    box(.397,.958,z,5.779,.053,.064,old);
    for(let i=0;i<40;i++)box(-2.437+.144*i,.473,z,.019,.951,.019,iron);
  }
  for(const z of [-6.45,.95]){
    const wait=enamel(512,256,(c,w,h)=>{
      c.fillStyle='#f8e5be';c.fillRect(0,0,w,h);
      letter(c,'▲  乗 車 口  ▲',256,115,64);
      letter(c,'U M   •   0 4',256,197,39,'#c6554b');
    });
    panel(-1.05,.005,z,1.06,.534,wait,turn,up);
  }
  shrubs(kit);
  // Main station totem. Front and back are independently readable.
  const sign=enamel(1100,484,stationName);
  box(1.84,1.59,3.15,2.071,.94,.126,iron);
  for(const s of [-1,1]){
    panel(1.84,1.59,3.15+s*.065,1.98,.87,sign,s===1?0:Math.PI);
    box(1.84+s*.841,.553,3.15,.077,1.175,.09,iron);
    box(1.84+s*.841,.112,3.15,.17,.216,.183,old);
  }
  box(1.84,2.073,3.15,2.11,.059,.19,butter);
  const light=lit('#ffe6a1'),aura=glow('#ff9d43',.31);
  for(const z of [-5.86,4.72,8.72]){
    rod(3.167,1.525,z,.054,3.05,iron);
    rod(3.167,.32,z,.091,.64,old);
    rod(2.83,3.035,z,.043,.742,iron).rotation.z=turn;
    box(2.48,2.98,z,.51,.116,.301,iron);
    box(2.48,2.906,z,.431,.045,.251,light);
    panel(2.48,2.862,z,1.623,1.525,aura);
    panel(2.48,2.862,z,1.669,1.525,aura,-turn);
    panel(2.48,.011,z,3.72,3.83,aura,0,up);
  }
  // Retro coin telescope on a brass fork.
  const x=2.71,z=-3.2;
  shadow(x,0,z,1.62,1.03);
  for(const [y,r,h,col] of [[.05,.223,.1,iron],[.123,.145,.08,old],[.659,.078,1.034,'#28706f'],[1.12,.138,.187,iron],[1.235,.118,.086,butter]]){
    rod(x,y,z,r,h,col);
  }
  for(const s of [-1,1]){
    box(x,1.327,z+s*.189,.118,.277,.044,old);
    for(const [dx,r,h,col] of [[0,.094,.344,'#df7450'],[-.197,.068,.123,iron],[-.243,.058,.045,blue],[.184,.111,.075,cream],[.223,.089,.01,blue]]){
      rod(x+dx,1.414,z+s*.088,r,h,col).rotation.z=turn;
    }
  }
  // A timber shelter at the north end of the platform.
  for(const p of [1.16,2.967]){
    box(p,1.393,-7.48,.123,2.782,.123,wood);
    box(p,.285,-7.48,.168,.57,.181,old);
    box(p,2.48,-7.48,.098,.825,.103,wood).rotation.z=p===1.16?-.73:.73;
    box(p,1.393,-10.51,.123,2.782,.123,wood);
    box(p,2.722,-9,.146,.188,4.49,wood);
  }
  for(let i=0;i<9;i++)box(1.175,2.841,-11+i*.548,4.724,.1,.095,wood);
  box(1.175,2.97,-8.847,4.758,.186,4.648,iron);
  for(let i=0;i<26;i++)box(-1.102+i*.18,3.078,-8.847,.067,.061,4.69,old);
  box(.179,2.745,-8.819,.154,.044,3.792,light);
  const time=enamel(512,512,dial);
  rod(1.16,2.1,-7.366,.298,.134,iron).rotation.x=turn;
  mesh(fixed,new T.CircleGeometry(.268,48),time,1.16,2.1,-7.295);
  for(const p of [-10.19,-7.882]){
    box(2.58,.206,p,.102,.411,.134,wood);box(1.39,.206,p,.102,.411,.134,wood);
  }
  for(let j=0;j<6;j++){
    box(2.034,.422,-9.958+j*.087,1.661,.049,.079,'#dc8951');
    box(2.034,.552+j*.083,-10.073,1.661,.074,.039,wood);
  }
  kit.bake();scene.add(fixed);
  return fixed;
}
