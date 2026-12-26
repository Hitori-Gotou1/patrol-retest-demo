import * as T from 'three';
import { batch } from './kit.js';
import { print } from './prints.js';

// The window illustration's cream carriages, pink waist stripe and sunset
// interiors. Paint the distant details once instead of modelling every strap.
function carriage(c,w,h){
  const ink='#342c4e';
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  const gradient=(y,height,...stops)=>{
    const g=c.createLinearGradient(0,y,0,y+height);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  };
  rect(0,0,w,h,gradient(0,h,'#858bb5','#fce3dc','#c7c2db','#9588b2','#665986'));
  rect(0,45,w,171,ink);
  rect(0,224,w,49,'#fc4778');
  rect(0,225,w,6,'#ff9b8a');
  for(let y=281;y<334;y+=9){
    rect(0,y,w,3,'#4d4163');
    rect(0,y+3,w,2,'#bfa9c9');
  }
  // Two types of windows alternate with the sliding door pairs.
  const glass=gradient(59,145,'#ffd78f','#fffad0','#ffda97','#ef8c68');
  function windowPane(x,width,door,people){
    const y=door?70:57;
    c.save();
    c.beginPath();c.roundRect(x,y,width,204-y,10);c.clip();
    rect(x,y,width,204-y,glass);
    rect(x,y+12,width,7,'#ffffeb');
    rect(x,y+26,width,3,'#9f5e5f');
    rect(x+width*.74,y,6,160,'#ae6862');
    rect(x,178,width,25,'#c97861');
    if(!door){
      for(let i=22;i<width-10;i+=35){
        rect(x+i,y+25,3,24,'#b37759');
        c.beginPath();c.arc(x+i+1,y+54,8,0,Math.PI*2);
        c.strokeStyle='#b37759';c.lineWidth=3;c.stroke();
      }
    }
    for(const dx of people){
      const rise=dx%2?18:0;
      c.fillStyle='#704257';
      c.beginPath();
      c.ellipse(x+dx,166-rise,21,24,-.28,0,2*Math.PI);
      c.ellipse(x+dx-7,214-rise,35,34,.23,0,2*Math.PI);
      c.fill();
    }
    c.transform(1,0,-.46,1,78,0);
    rect(x+8,y,22,170,'#fff8ea56');rect(x+34,y,8,170,'#fff8ea45');
    c.restore();
  }
  for(let i=0;i<3;i++){
    const x=125+540*i;
    rect(x,36,206,305,ink);
    for(let k=0;k<2;k++){
      const d=x+5+k*101;
      rect(d,41,95,290,'#cfc3cc');
      rect(d,222,95,52,'#eb406f');
      rect(d+4,65,87,145,'#554363');
      windowPane(d+9,76,true,(i+k)%3===1?[47]:[]);
    }
    if(i<2){
      windowPane(x+225,145,false,i?[97]:[41,108]);
      windowPane(x+380,143,false,i?[29,95]:[]);
    }
  }
  windowPane(15,92,false,[]);windowPane(w-107,92,false,[35]);
  rect(698,4,140,34,ink);
  c.fillStyle='#ffce87';c.font='bold 24px sans-serif';c.textAlign='center';
  c.fillText('各停  新宿',768,30);
  c.fillStyle='#ede6d1';c.font='bold 18px monospace';
  c.fillText('1187',1011,305);
  rect(0,0,w,4,'#f9efe2');
}

function girder(c,w,h){
  const gradient=c.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'#242041');gradient.addColorStop(.6,'#615c8a');gradient.addColorStop(1,'#8f7092');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let i=0;i<860;i++){
    c.fillStyle=i%2?'#24163120':'#cee1ff1a';
    c.fillRect(i*911%w,i*137%h,i%5+1,i%3+2);
  }
  for(const y of [19,h-23]){
    c.fillStyle='#21193c';c.fillRect(0,y-10,w,2);
    for(let x=19;x<w;x+=46){
      c.fillStyle='#2d284c';c.beginPath();c.arc(x,y,5,0,2*Math.PI);c.fill();
      c.fillStyle='#abb6db';c.fillRect(x-3,y-4,6,2);
    }
  }
}

function fence(c,w,h){
  c.lineWidth=2;
  for(const [offset,color] of [[2,'#201e39'],[0,'#8179a1']]){
    c.strokeStyle=color;c.beginPath();
    for(let x=-h;x<=w;x+=48){
      c.moveTo(x,offset);c.lineTo(x+h,h+offset);
      c.moveTo(x,h+offset);c.lineTo(x+h,offset);
    }
    c.stroke();
  }
}

export function buildRailway(kit,scene){
  const {box,rod,panel,lit,glow,cable,turn}=kit;
  const ink='#231e38', iron='#484460', rim='#867698', strip=lit('#e3949a');
  const warm=lit('#ffeac2'), pool=glow('#ff984d',.68);
  const printMat=(w,h,draw)=>new T.MeshBasicMaterial({map:print(w,h,draw)});
  const z=-9.2;
  box(0,2.99,z,24,.52,2.52,ink);
  const plates=printMat(512,192,girder);
  plates.map.wrapS=T.RepeatWrapping;
  plates.map.repeat.x=22;
  panel(0,2.99,-7.932,24,.52,plates);
  for(const y of [2.73,3.25]){
    box(0,y,z,24,.073,2.66,iron);
    box(0,y,-7.86,24,.02,.025,y>3?rim:strip);
  }
  for(let i=-11;i<=11;i++){
    box(i*24/22,2.99,-7.913,.05,.51,.105,iron);
    box(i*24/22,2.99,-7.856,.058,.51,.014,rim);
    box(i*24/22,2.72,z,.105,.105,2.49,iron);
  }
  for(const dz of [-.63,.63])box(0,3.31,z+dz,24,.06,.076,rim);
  for(const x of [-9.6,-3.2,3.2,9.6]){
    box(x,1.34,z,.72,2.68,2.11,iron);
    box(x,2.5,z,1.39,.29,2.15,rim);
    box(x,.33,z,.88,.66,2.21,ink);
    for(const side of [-1,1]){
      box(x+side*.39,2.27,z,.31,.71,2.1,iron).rotation.z=-side*.69;
      box(x+side*.29,1.54,z+1.06,.045,1.87,.035,rim);
    }
    const lamp=x-Math.sign(x)*.77;
    box(lamp,2.62,-7.98,.49,.11,.19,ink);
    box(lamp,2.562,-7.94,.42,.055,.14,warm);
    panel(lamp,2.49,-7.8,1.72,1.34,pool);
    panel(lamp,.034,-8.1,3.07,2.83,pool,0,-turn);
  }
  // Power gantries stand clear of the moving roof and pantographs.
  for(const x of [-10.5,-3.5,3.5,10.5]){
    for(const dz of [-1.12,1.12])box(x,5.12,z+dz,.087,3.7,.087,iron);
    for(const y of [6.63,6.96])box(x,y,z,.09,.07,2.72,ink);
    for(let j=-4;j<=4;j++)box(x,6.79,z+j*.27,.046,.43,.039,iron).rotation.x=j%2?.69:-.69;
    box(x,6.34,z,.04,.59,.04,iron);
    for(let n=0;n<4;n++)rod(x,6.19+n*.072,z,.066,.04,rim);
    if(x<10){
      for(const dz of [0,1.13])cable([[x,6.91,z+dz],[x+3.5,6.53,z+dz],[x+7,6.91,z+dz]],.013,ink);
      for(let j=1;j<4;j++)box(x+1.75*j,6.31,z,.018,.6,.018,ink);
    }
  }
  box(0,6.03,z,24,.024,.024,ink);

  // Repeat a pair of coaches. Extra cars at each end keep the join outside
  // the playable street, even when looking along the line from the barrier.
  const train=new T.Group(), face=printMat(1536,348,carriage);
  const haze=glow('#ff9966',.22);
  for(let i=-4;i<=2;i++){
    const x=i*8.64;
    const block=(dx,y,dz,w,h,d,m)=>box(x+dx,y,z+dz,w,h,d,m,0,train);
    block(0,4.57,0,8.5,1.91,1.9,iron);
    panel(x,4.57,z+.953,8.49,1.91,face,0,0,train);
    panel(x,4.71,z+.975,8.68,2.27,haze,0,0,train);
    block(0,3.55,0,8,.24,1.52,ink);
    block(4.3,4.48,0,.21,1.61,1.52,ink);
    block(0,5.56,0,8.33,.1,1.76,rim);
    for(const dx of [-2.81,2.81]){
      block(dx,3.43,0,1.36,.18,1.69,iron);
      block(dx,5.69,0,1.88,.17,1.14,iron);
      block(dx,5.72,.57,1.68,.051,.02,ink);
    }
    if(i%2){
      block(0,6.01,0,.68,.045,.75,ink);
      for(const side of [-1,1]){
        block(.26,5.72,side*.26,.58,.033,.039,ink).rotation.z=.39;
        block(.26,5.92,side*.26,.58,.033,.039,ink).rotation.z=-.39;
      }
    }
  }
  batch(train);
  scene.add(train);
  const travel=17.28;
  const line=new T.Box3().setFromObject(train);
  line.max.x+=travel;

  const net=printMat(384,192,fence);
  net.map.wrapS=T.RepeatWrapping;net.map.repeat.x=8;
  net.alphaTest=.33;
  panel(0,.5,-7.055,12,.81,net);
  for(let x=-6;x<=6;x+=1.5)rod(x,.485,-7.043,.032,.97,iron);
  for(const y of [.09,.93])rod(0,y,-7.05,.04,12,rim).rotation.z=turn;
  const yellow=lit('#ffb835');
  const post=-1.07;
  box(post,.56,-6.85,.38,1.12,.3,ink);
  box(post,.605,-6.836,.404,1,.282,yellow);
  box(post,1.46,-6.85,.09,1.68,.09,iron);
  box(post,.565,-6.669,.348,1.01,.073,iron);
  for(let i=0;i<5;i++)box(post,.18+.052*i,-6.628,.22,.022,.02,ink);
  const plate=printMat(512,224,c=>{
    c.fillStyle='#212139';c.fillRect(0,0,512,224);
    c.textAlign='center';c.fillStyle='#ffe2a0';c.font='bold 108px sans-serif';
    c.fillText('下北沢',256,118);
    c.fillStyle='#ff9770';c.font='bold 44px monospace';c.fillText('SHIMOKITAZAWA',256,188);
  });
  box(post,1.255,-6.81,.73,.325,.13,yellow);
  panel(post,1.255,-6.741,.695,.296,plate);
  rod(post,.815,-6.612,.111,.049,ink).rotation.x=turn;
  rod(post,.815,-6.58,.081,.041,warm).rotation.x=turn;
  const signals=[];
  const crossing=new T.Box3();
  for(const side of [-1,1]){
    const arm=box(post,2.065,-6.85,.095,.853,.052,yellow);
    arm.rotation.z=side*.84;
    for(const step of [-3,-1,1,3]){
      const band=box(post-side*.0745*step,2.065+.0667*step,-6.81,.096,.103,.023,ink);
      band.rotation.z=arm.rotation.z;
    }
    const x=post+side*.172;
    rod(x,1.61,-6.849,.166,.198,ink).rotation.x=turn;
    rod(x,1.61,-6.739,.139,.052,iron).rotation.x=turn;
    const light=lit('#ff5235'), halo=glow('#ff3526',.75);
    const lens=rod(x,1.61,-6.705,.113,.037,light);
    lens.rotation.x=turn;
    crossing.expandByObject(lens);
    crossing.expandByObject(panel(x,1.61,-6.655,1.12,1.12,halo));
    signals.push({light,halo,side});
  }
  function set(progress){
    train.position.x=progress*travel;
    const pulse=Math.cos(progress*12*Math.PI);
    for(const {light,halo,side} of signals){
      const level=.5+.5*pulse*side;
      light.color.setRGB(.115+.885*level,.008+.072*level,.014+.025*level);
      halo.opacity=.06+.75*level;
    }
  }
  set(0);
  return {set,visible:frustum=>frustum.intersectsBox(line)||frustum.intersectsBox(crossing)};
}
