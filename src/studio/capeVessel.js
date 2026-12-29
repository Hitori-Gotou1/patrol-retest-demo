import * as T from 'three';
import { print } from './prints.js';
import { createKit } from './kit.js';
import { seeded } from './coastSky.js';
import { enamel, letter } from './coastArt.js';
import { vessel } from './capeLayout.js';

const ink='#192843',white='#ffe6b3',coral='#db4b3f',blue='#1b7383',brass='#e8ac52';

// Taper the bow and keep a flat transom aft. All bands share the same
// stations, so the painted gunwale and waterline meet at the stem.
function hull(kit){
  const stations=[[-2.81,.825,.016],[-2.51,1.01,0],[-1.66,1.12,0],[.94,1.12,.02],[1.65,.963,.09],[2.35,.62,.24],[3.06,.048,.53]];
  const layers=[[-.24,.68],[.02,.83],[.137,.89],[.62,.98],[.76,1],[.86,1]];
  for(let i=1;i<layers.length;i++){
    const vertices=[],indices=[];
    for(let j=0;j<stations.length;j++){
      const [z,w,rise]=stations[j];
      for(const [y,b] of [layers[i-1],layers[i]]){
        for(const s of [-1,1])vertices.push(s*w*b,y+rise*b*b,z);
      }
      if(j===0)indices.push(0,2,1,2,3,1);
      if(!j)continue;
      const n=j*4;
      for(const [a,b] of [[0,2],[2,3],[3,1]])indices.push(n+a-4,n+a,n+b,n+b,n+b-4,n+a-4);
      if(j===stations.length-1)indices.push(n,n+1,n+2,n+2,n+1,n+3);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
    geo.computeVertexNormals();
    kit.mesh(kit.fixed,geo,new T.MeshLambertMaterial({side:T.DoubleSide,color:[ink,coral,white,blue,white,ink][i]}),0,0,0);
  }
}

export function buildVessel(scene){
  const kit=createKit(),{box,rod,mesh,panel,turn,fixed,lit,glow,cable}=kit;
  hull(kit);
  const litCabin=lit('#ffcc74'),signalLamp=lit('#fff8b1'),red=lit('#ff674f');
  // Raised wheelhouse, windows, lifebelts, port and starboard nav lamps.
  box(0,1.34,-.147,1.58,.99,1.88,white);
  box(0,1.83,-.147,1.644,.599,1.919,ink);
  for(let i=-1;i<2;i++)box(i*.51,1.854,.829,.463,.443,.036,i?litCabin:'#c87552');
  box(0,2.16,-.147,1.896,.13,2.157,coral);
  box(0,2.075,-.147,1.904,.048,2.164,white);
  const name=enamel(512,160,(c,w,h)=>{
    c.fillStyle='#15485d';c.fillRect(0,0,w,h);
    letter(c,'星  砂  丸',256,117,96,'#fff1c0','serif');
  });
  for(const s of [-1,1]){
    panel(s*.795,1.313,.112,.81,.251,name,s*turn);
    for(let j=0;j<3;j++)box(s*.826,1.865,-.762+j*.609,.033,.392,.536,j===1?'#cc8055':litCabin);
    const ring=mesh(fixed,new T.TorusGeometry(.221,.054,7,32),coral,s*.834,1.33,-.699);
    ring.rotation.y=turn;
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2;
      box(s*.838,1.33+.219*Math.cos(a),-.699+.219*Math.sin(a),.115,.121,.094,white);
    }
    rod(s*.894,2.287,.027,.092,.107,s>0?red:lit('#55efc6'));
    for(let j=0;j<4;j++)rod(s*.955,1.111,-2.531+j*1.22,.022,.548,white);
    box(s*.954,1.358,-.701,.044,.052,3.707,white);
    for(let j=0;j<4;j++){
      const z=-2.18+.998*j;
      mesh(fixed,new T.TorusGeometry(.174,.069,8,23),ink,s*1.059,.522,z).rotation.y=turn;
      cable([[s*1.05,.73,z],[s*1.16,.96,z],[s*.96,1.34,z]],.019,'#bf8b5e');
    }
  }
  panel(0,1.224,.8,1.013,.317,name);
  for(let j=0;j<4;j++)box((j%2-.5)*.77,1.057+Math.floor(j/2)*.315,-1.916,.724,.304,.889,j%2?blue:coral);
  rod(0,2.711,-.44,.148,.981,ink);
  rod(0,3.325,-.44,.053,1.739,white);
  rod(0,4.231,-.44,.063,.104,red);
  box(0,3.286,-.44,1.623,.068,.068,ink);
  for(const s of [-1,1]){
    cable([[s*.72,3.299,-.44],[s*.89,2.199,-.55]],.016,ink);
    rod(s*.66,3.371,-.44,.048,.14,brass);
  }
  // Pennants along the two stays.
  for(const end of [-2.67,2.86]){
    rod(0,1.434,end,.037,1.04,ink);
    cable([[0,4.045,-.44],[0,2.81,(end-.44)/2],[0,1.93,end]],.014,ink);
    for(let k=0;k<7;k++){
      const u=(k+.56)/7,z=-.44+(end+.44)*u,y=4.045-2.115*u-.176*Math.sin(Math.PI*u);
      const tri=new T.BufferGeometry();
      const dir=Math.sign(end)*.154;
      tri.setAttribute('position',new T.Float32BufferAttribute([0,.104,-dir,0,-.104,dir,-.16,-.34,.035],3));
      tri.computeVertexNormals();
      mesh(fixed,tri,new T.MeshBasicMaterial({side:T.DoubleSide,color:[0xfa4f68,0xfada69,0x5be1c9,0xf7eeee][k%4]}),0,y,z);
    }
  }
  rod(0,2.339,.48,.169,.219,ink);
  rod(0,2.531,.48,.14,.219,signalLamp);
  rod(0,2.698,.48,.181,.064,ink);
  kit.bake();
  const light=glow('#ff9f45',.7);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:light.map,color:0xffab5c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.position.set(0,2.57,.48);fixed.add(sprite);
  const random=seeded(101);
  function foam(wake){
    const map=print(512,1024,(c,w,h)=>{
      for(let i=0;i<6100;i++){
        const x=random()*2-1,y=random(),a=Math.abs(x);
        if(wake?Math.abs(a-(.16+y*.73))>.04+.15*y:Math.abs(Math.hypot(x,y*2-1)-.71)>.23)continue;
        c.fillStyle=wake?'#fffbd598':random()>.58?'#1a27477b':'#ffd4895c';
        c.globalAlpha=(wake?1-y:1)*random();
        c.fillRect(w*(x+1)/2,h*y,random()*12+1,random()*9+3);
      }
    });
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  }
  const track=foam(true),base=foam(false);
  const water=new T.Group();scene.add(water,fixed);
  panel(0,.015,0,4.64,8.05,base,0,-turn,water);
  panel(0,.026,-5.89,9.293,11.19,track,0,-turn,water);
  return at=>{
    const {x,z,yaw,wake}=vessel(at);
    const roll=Math.sin(at*26);
    fixed.position.set(x,-1.72+.039*roll,z);
    fixed.rotation.set(.025*Math.sin(at*33),yaw,.052*roll,'YXZ');
    water.position.set(x,-1.72,z);water.rotation.y=yaw;
    track.opacity=wake;
    const answer=T.MathUtils.smoothstep(at,.08,.19);
    sprite.scale.setScalar(.68+answer*(1.28+.43*Math.sin(at*32)));
    signalLamp.color.set(answer>.5?'#fffada':'#da7651');
  };
}
