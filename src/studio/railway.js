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

// Two rows in one atlas. The door, chamfer and windscreen wrap around
// the end of each coach, including the lamps seen almost in profile.
function cabPrint(c,w,h){
  const ink='#211d38';
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  const glass=c.createLinearGradient(0,60,0,214);
  glass.addColorStop(0,'#313454');glass.addColorStop(.62,'#74649b');glass.addColorStop(1,'#f8ac8a');
  for(const row of [0,1]){
    c.save();
    c.translate(0,row*h/2);
    rect(0,0,w,348,'#9990ac');
    rect(0,0,w,13,'#fce3dc');
    rect(0,17,w,242,ink);
    rect(0,224,w,49,'#fc4778');
    rect(0,225,w,6,'#ff9b8a');
    rect(0,274,w,8,'#ffe8d4');
    rect(0,321,w,27,'#64567a');
    for(let y=295;y<319;y+=7)rect(0,y,w,3,'#514864');
    // Driver's door on the near side. Only the side and bevel reverse.
    c.save();
    if(row){c.translate(322,0);c.scale(-1,1);}
    rect(0,0,9,348,ink);
    rect(14,56,82,284,ink);
    rect(19,61,72,274,'#b7adc4');
    rect(19,224,72,49,'#eb406f');
    rect(23,65,64,152,ink);
    rect(28,71,54,141,glass);
    rect(73,268,12,21,ink);rect(78,269,4,19,'#fff8e7');
    rect(102,61,115,149,glass);
    rect(224,61,96,149,glass);
    // Only the leading cab has a driver and an illuminated console.
    rect(116,146,16,64,ink);rect(116,191,47,19,ink);
    rect(240,167,73,43,ink);
    if(!row){
      c.beginPath();c.arc(148,131,18,0,Math.PI*2);c.fill();
      rect(128,109,40,17,ink);rect(138,121,41,5,ink);
      c.beginPath();c.moveTo(114,211);c.lineTo(125,150);c.lineTo(157,142);
      c.lineTo(192,187);c.lineTo(235,185);c.lineTo(235,211);c.fill();
      rect(251,161,26,6,'#9ffff1');
    }
    c.save();c.transform(1,0,-.32,1,0,0);
    for(const x of [192,285])rect(x,62,15,144,'#ffe7e738');
    c.restore();
    rect(230,208,84,59,ink);
    const lamp=row?'#ff2143':'#fff8c7';
    c.fillStyle=lamp;c.shadowBlur=17;c.shadowColor=lamp;
    c.beginPath();c.roundRect(239,217,66,40,15);c.fill();
    rect(246,222,52,8,row?'#ffc09e':'#ffffff');
    c.restore();
    rect(326,60,196,151,glass);
    rect(334,182,180,32,ink);
    for(const x of [357,455]){
      c.save();c.translate(x,191);c.rotate(.36);rect(0,-105,5,113,ink);c.restore();
    }
    c.textAlign='center';c.font='bold 33px sans-serif';
    c.fillStyle='#ffe99b';c.fillText('各停  新宿',424,51);
    c.fillStyle='#ffbe79';c.font='bold 31px sans-serif';
    c.fillText('各停  新宿',row?211:111,51);
    c.restore();
  }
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
      for(const dz of [0,1.13]){
        const sag=dz ? .16 : .54;
        cable([[x,6.91,z+dz],[x+3.5,6.91-sag,z+dz],[x+7,6.91,z+dz]],.013,ink);
      }
      for(let j=1;j<4;j++)box(x+1.75*j,6.31,z,.018,.6,.018,ink);
    }
  }
  box(0,6.03,z,24,.024,.024,ink);

  // Three coaches, with gangways only between them.
  const train=new T.Group(), face=printMat(1536,348,carriage);
  const haze=glow('#ff9966',.22);
  for(let i=-1;i<=1;i++){
    const x=i*8.64;
    const block=(dx,y,dz,w,h,d,m)=>box(x+dx,y,z+dz,w,h,d,m,0,train);
    block(0,4.57,0,8.5,1.91,1.9,iron);
    panel(x,4.57,z+.953,8.49,1.91,face,0,0,train);
    panel(x,4.71,z+.975,8.68,2.27,haze,0,0,train);
    block(0,3.55,0,8,.24,1.52,ink);
    if(i<1)block(4.32,4.48,0,.2,1.61,1.52,ink);
    block(0,5.56,0,8.33,.1,1.76,rim);
    for(const dx of [-2.81,2.81]){
      block(dx,3.43,0,1.36,.18,1.69,iron);
      block(dx,5.69,0,1.88,.17,1.14,iron);
      block(dx,5.72,.57,1.68,.051,.02,ink);
    }
    if(i){
      block(0,6.01,0,.68,.045,.75,ink);
      for(const side of [-1,1]){
        block(.26,5.72,side*.26,.58,.033,.039,ink).rotation.z=.39;
        block(.26,5.92,side*.26,.58,.033,.039,ink).rotation.z=-.39;
      }
    }
  }
  const cab=printMat(526,696,cabPrint);
  const end=8.64+4.25, corner=end+1.22, tip=corner+.39;
  const outline=new T.Shape();
  outline.moveTo(end,-.95);outline.lineTo(corner,-.95);outline.lineTo(tip,-.56);
  outline.lineTo(tip,.56);outline.lineTo(corner,.95);outline.lineTo(end,.95);
  const shell=new T.ExtrudeGeometry(outline,{depth:1.91,bevelEnabled:false});
  // All six washes share one draw call, with a much softer tint on the rail.
  const flare=glow('#fff',1);
  flare.vertexColors=true;
  for(const side of [-1,1]){
    const body=kit.mesh(train,shell,iron,0,3.615,z);
    body.rotation.x=-turn;
    if(side<0)body.rotation.z=Math.PI;
    box(side*(end+.54),5.55,z,1.35,.07,1.75,rim,0,train);
    box(side*(end+.45),3.515,z,1.57,.2,1.53,ink,0,train);
    function wrap(x,dz,width,angle,offset,size){
      const obj=panel(x*side,4.57,z+dz,width,1.91,cab,angle*side,0,train);
      const uv=obj.geometry.attributes.uv;
      for(let n=0;n<uv.count;n++){
        uv.setXY(n,(offset+.5+uv.getX(n)*(size-1))/526,(uv.getY(n)+(side>0?1:0))/2);
      }
    }
    wrap(end+.61,.953,1.225,0,side>0?0:100,222);
    wrap(corner+.198,.758,.556,turn/2,side>0?222:0,100);
    wrap(tip+.003,0,1.122,turn,322,204);
    const tint=new T.Color(side>0?'#ffe2a1':'#ff1933');
    function wash(y,depth,width,height,opacity){
      const {geometry}=panel(side*(corner+.2),y,depth,width,height,flare,0,0,train);
      const color=new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*4),4);
      for(let n=0;n<color.count;n++)color.setXYZW(n,tint.r,tint.g,tint.b,opacity);
      geometry.setAttribute('color',color);
    }
    wash(4.12,z+.985,1.57,1.55,side>0?.6:.84);
    wash(4.12,z+.99,2.45,.15,side>0?.52:.73);
    wash(3.18,-7.83,2.75,.45,side>0?.17:.23);
  }
  batch(train);
  scene.add(train);
  // At .28 the nose is just right of the centre line and at .72 the
  // tail just left. Cull against the entire sweep so the first empty
  // frame does not suspend a train that is about to enter the picture.
  const travel=(tip-1.07)/.22;
  const line=new T.Box3().setFromObject(train);
  line.min.x-=travel/2;
  line.max.x+=travel/2;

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
  // Inside the alley the wet road only catches a cab light while the
  // lamp is framed by the gap between the two retaining walls.
  const spill=new T.Vector4();
  const apron=new T.Box3(new T.Vector3(-1.84,0,-7.1),new T.Vector3(1.84,.03,-2.7));
  function set(progress){
    train.visible=progress>0&&progress<1;
    train.position.x=(progress-.5)*travel;
    const head=progress<.5;
    const lamp=train.position.x+(head?1:-1)*(corner+.2);
    const intensity=1-T.MathUtils.smoothstep(Math.abs(lamp),1.15,3.4);
    spill.set(lamp*.69,intensity,intensity*(head ? .69 : .035),intensity*(head ? .37 : .12));
    const warning=T.MathUtils.smoothstep(Math.min(progress,1-progress),0,.14);
    const pulse=Math.cos(progress*12*Math.PI);
    for(const {light,halo,side} of signals){
      const level=warning*(.5+.5*pulse*side);
      light.color.setRGB(.115+.885*level,.008+.072*level,.014+.025*level);
      halo.opacity=.06+.75*level;
    }
  }
  set(0);
  return {set,spill,visible:(frustum,wet)=>frustum.intersectsBox(line)||
    frustum.intersectsBox(crossing)||(wet&&frustum.intersectsBox(apron))};
}
