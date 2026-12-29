import * as T from 'three';
import { print } from './prints.js';
import { createKit } from './kit.js';
import { carX, carZ, doors } from './coastLayout.js';
import { blue, cream, mint, letter, enamel, routeMark } from './coastArt.js';

const green='#116959', rim='#164249', steel='#857984', ink='#252334', gold='#f7ad5c';
const side=1.34;

// A double-ended single car. Real openings, including the two sliding door
// pairs, allow a walk from the platform all the way to the far vestibule.
export function buildCar(scene){
  const kit=createKit();
  const {box,rod,panel,lit,mesh,fixed,cable,glow,up,turn}=kit;
  const pearl=lit('#fff5ce');
  const gleam=glow('#ffac53',.56);
  const number=enamel(480,120,(c,w,h)=>{
    c.fillStyle=green;c.fillRect(0,0,w,h);
    letter(c,'6 0 4',w/2,96,95,cream,'serif');
  });
  const name=enamel(640,176,(c,w,h)=>{
    c.fillStyle='#271e2b';c.fillRect(0,0,w,h);
    c.fillStyle='#db6044';c.fillRect(8,9,129,158);
    letter(c,'各',72,72,57,cream);letter(c,'停',72,141,57,cream);
    letter(c,'星 ヶ 浜',388,103,95,cream);
    letter(c,'H O S H I G A H A M A',388,152,26,'#ffcc87','monospace');
  });
  const badge=enamel(384,384,routeMark);
  const glass=enamel(384,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    ['#182540','#505285','#fa9880','#6a5476','#242e46'].forEach((v,i)=>g.addColorStop(i/4,v));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.transform(1,0,-.5,1,0,0);
    for(const [x,d] of [[50,22],[290,70],[373,19],[506,46]]){
      c.fillStyle='#ffedbd36';c.fillRect(x,0,d,h);
    }
    for(let y=125;y<218;y+=11){c.fillStyle='#17263f';c.fillRect(0,y,720,3);}
  });
  const poster=enamel(768,192,(c,w,h)=>{
    c.fillStyle='#ffdea2';c.fillRect(0,0,w,h);
    c.fillStyle='#185968';c.fillRect(0,0,w,27);
    letter(c,'海風線    •    UMIKAZE LINE',w/2,71,35);
    c.fillStyle='#cc674b';c.fillRect(91,108,586,8);
    ['海風','白灯台','帆影湾','潮見'].forEach((label,i)=>{
      c.beginPath();c.arc(91+195*i,112,13,0,2*Math.PI);c.fillStyle=i?blue:'#d8414b';c.fill();
      letter(c,label,91+195*i,165,30);
    });
  });
  // Enamel nose, destination blind, split windows, wipers and headmark.
  for(const s of [-1,1]){
    const facing=s===1?0:Math.PI;
    const face=(x,y,z,w,h,d,col)=>box(x,y,z*s,w,h,d,col);
    face(0,1.14,5.612,2.48,2.4,.166,green);
    face(0,1.608,5.69,2.47,1.403,.04,cream);
    for(const x of [-1.232,1.232]){
      rod(x,1.12,s*5.58,.12,2.365,green);
      rod(x,1.61,s*5.58,.122,1.39,cream);
    }
    face(0,.845,5.72,2.455,.054,.041,gold);
    face(0,.093,5.715,2.49,.052,.055,mint);
    for(let i=-1;i<=1;i++){
      const x=i*.796,w=i?.718:.772;
      face(x,1.505,5.721,w+.049,1.064,.034,rim);
      face(x,1.505,5.74,w,.993,.027,ink);
      panel(x,1.505,5.758*s,w-.032,.944,glass,facing);
      face(x,1.825,5.765,w,.031,.018,rim);
      face(x,1.05,5.78,w,.028,.022,steel);
      face(x-.075,1.23,5.782,.019,.49,.016,ink).rotation.z=-.52;
      face(x,1.42,5.782,.025,.433,.016,ink).rotation.z=.19;
    }
    face(0,2.169,5.73,1.035,.286,.081,ink);
    panel(0,2.17,5.78*s,.968,.253,name,facing);
    for(const x of [-.911,.911]){
      for(const [z,r,d,col] of [[5.76,.16,.1,rim],[5.82,.122,.05,gold],[5.86,.097,.039,pearl]]){
        rod(x,.584,s*z,r,d,col).rotation.x=turn;
      }
      face(x,.287,5.75,.229,.093,.06,ink);
      face(x,.287,5.783,.168,.057,.034,lit('#ff594e'));
      panel(x,.584,s*5.91,1.31,1.31,gleam,facing);
    }
    rod(0,.623,s*5.792,.37,.122,rim).rotation.x=turn;
    mesh(fixed,new T.CircleGeometry(.346,48),badge,0,.623,s*5.857).rotation.y=facing;
    face(0,-.104,5.68,2.686,.18,.24,ink);
    face(0,-.291,5.86,.34,.243,.49,steel);
    face(0,-.34,6.07,.262,.166,.28,ink);
    for(const x of [-.78,.56])cable([[x,0,5.85*s],[x+.17,-.44,6*s],[x+.46,-.12,5.82*s]],.031);
    panel(0,1.686,s*5.514,1.9,.46,poster,facing+Math.PI);
    face(0,.61,5.511,2.47,1.1,.076,'#9a5945');
    for(let z=-1;z<=1;z+=.21)face(z,.61,5.46,.016,1,.022,'#d08e57');
  }

  // Patterned moquette, with a worn top edge on each backrest.
  const weave=new T.MeshLambertMaterial({map:print(1536,128,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [at,col] of [[0,'#ff9e7b'],[.08,'#b54a56'],[.85,'#a73546'],[1,'#561f32']])g.addColorStop(at,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=24)for(let y=9;y<h;y+=22){
      c.fillStyle='#ffdb9531';
      c.save();c.translate(x+(y%4===1?0:12),y);c.rotate(.785);c.fillRect(-3,-3,6,6);c.restore();
    }
    for(let x=0;x<w;x+=3){c.fillStyle='#39183214';c.fillRect(x,0,1,h);}
  })});
  // Ceiling, floorboards and pantograph.
  box(0,-.098,0,2.67,.19,11.32,ink);
  box(0,-.385,0,1.96,.45,10,steel);
  for(let i=0;i<22;i++)box((i-10.5)*.12,.002,0,.118,.012,11.2,i%3?'#9a6044':'#a87151');
  box(0,2.343,0,2.693,.158,11.54,'#ebe2c7');
  box(0,2.46,0,2.56,.158,11.46,rim);
  box(0,2.551,0,2.33,.12,11.19,steel);
  for(const z of [-4.5,-1.5,1.5,4.5]){
    box(0,2.655,z,1.43,.22,1.46,'#826e76');
    for(let i=-3;i<=3;i++)box(i*.185,2.78,z,.125,.05,1.36,rim);
  }
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      const bar=box(.36*s,3.06,.434*j,.047,.92,.059,ink);
      bar.rotation.x=-.47*j;
    }
    rod(0,3.48,.245*s,.035,1.86,ink).rotation.z=turn;
    for(const z of [-4.61,-2.76,-.91,.94,2.79,4.64]){
      box(.557*s,2.231,z,.209,.065,1.64,'#bd8a64');
      box(.557*s,2.19,z,.165,.046,1.56,pearl);
    }
    const x=side*s;
    // Three broad observation windows. No opaque glass over the sea.
    box(x,2.192,0,.1,.253,11.18,cream);
    box(x,2.352,0,.142,.078,11.16,green);
    for(const [z,length] of [[0,5.94],[-5.12,.925],[5.12,.925],...(s<0?[[3.7,1.46],[-3.7,1.46]]:[])]){
      box(x,.307,z,.12,.956,length,green);
      box(x,.831,z,.125,.078,length,gold);
      box(x,.915,z,.129,.128,length,cream);
      box(x,1.012,z,.154,.077,length,rim);
      box(x,2.012,z,.147,.074,length,rim);
      box(x,1.899,z,.12,.032,length,rim);
      box(x-s*.079,.592,z,.06,.8,length,'#b6734d');
      box(x-s*.121,1.002,z,.104,.06,length,gold);
    }
    for(const z of [-5.44,-4.45,-2.89,-.978,.978,2.89,4.45,5.44]){
      box(x,1.49,z,.155,1.18,.105,rim);
      box(x,1.505,z,.166,1.17,.058,cream);
    }
    panel(x+s*.062,.508,0,.61,.148,number,s*turn);
    for(const z of [-1.79,1.79])panel(x-s*.061,2.162,z,1.118,.246,poster,-s*turn);
    const length=s===1?5.13:9.35;
    box(s*.96,.21,0,.58,.37,length,ink);
    box(s*1.177,.724,0,.157,.48,length,'#9d4050');
    panel(s*1.097,.724,0,length,.478,weave,-s*turn);
    panel(s*.96,.512,0,length,.589,weave,turn,up);
    box(s*.96,.429,0,.61,.162,length,'#af4857');
    rod(s*.66,.446,0,.063,length,'#e77559').rotation.x=turn;
    for(let j=-Math.floor(length);j<=Math.floor(length);j++){
      box(s*.959,.514,j*.488,.61,.012,.017,'#813d47');
      box(s*1.093,.76,j*.488,.018,.43,.017,'#773449');
    }
    for(const z of [-length/2,length/2]){
      box(s*.964,.55,z,.603,.608,.071,'#ae7656');
      rod(s*.658,1.382,z,.026,1.646,'#ffd49b');
    }
    rod(s*.669,2.111,0,.026,10.74,steel).rotation.x=turn;
    for(let i=-9;i<=9;i++){
      const z=i*.55;
      if(s>0&&(i===0||Math.abs(z)>2.6))continue;
      box(s*.669,1.981,z,.031,.24,.05,'#b47a4a');
      mesh(fixed,new T.TorusGeometry(.081,.014,6,20),cream,s*.669,1.805,z);
    }
  }
  kit.bake();
  fixed.position.set(carX,0,carZ);
  scene.add(fixed);
  // Pocket doors live in the body, outside the cabin trim. Use one mesh
  // per leaf so they slide while the car itself stays in the camera frame.
  const leaves=[];
  for(const z of doors)for(const s of [-1,1]){
    const leaf=createKit();
    leaf.box(0,.473,0,.056,.946,.742,green);
    for(const dz of [-.33,.33])leaf.box(0,1.51,dz,.065,1.144,.082,cream);
    for(const y of [.909,1.997])leaf.box(0,y,0,.066,.146,.742,cream);
    leaf.box(0,.823,0,.067,.056,.742,gold);
    leaf.box(0,1.002,0,.071,.033,.68,rim);
    leaf.bake();scene.add(leaf.fixed);
    leaves.push({leaf:leaf.fixed,z,s});
  }
  return closed=>{
    for(const {leaf,z,s} of leaves)leaf.position.set(-2.647,0,z+s*(.371+.746*(1-closed)));
  };
}
