import * as T from 'three';
import { createKit } from './kit.js';
import { print } from './prints.js';
import { letter, enamel, cream } from './coastArt.js';
import { seeded } from './coastSky.js';

const wood='#935443',iron='#2c374e',red='#ca373a',rope='#dea463',teal='#237872';
function boards(c,w,h){
  const r=seeded(331);
  for(let i=0;i<48;i++){
    const y=h*i/48,step=h/48;
    c.fillStyle='#402c3a';c.fillRect(0,y,w,step+1);
    c.fillStyle=['#b77654','#bc8562','#bf7959','#bd7f62'][Math.floor(r()*4)];
    c.fillRect(0,y,w,step-2);
    for(let j=0;j<78;j++){
      c.fillStyle=j%5?'#6d354223':'#f1a85b5c';
      c.fillRect(r()*w,y+r()*step,r()**3*w*.43,.4+r()*2.5);
    }
    for(const x of [58,w-58])for(const dy of [7,step-10]){
      c.beginPath();c.arc(x,y+dy,3.6,0,6.29);c.fillStyle='#493043';c.fill();
    }
    c.fillStyle='#ffd18d';c.fillRect(0,y,w,1.8);
  }
  c.fillStyle='#361d4652';c.transform(1,-.694,0,1,0,0);
  for(let i=0;i<11;i++)c.fillRect(w*.175,i*h/6,w*.795,21);
  for(const x of [.152,.419,.691])c.fillRect(x*w,0,9,h*1.5);
}
function postbox({box,rod,shadow,panel,mesh,fixed}){
  const x=-1.6,z=3.3;
  shadow(x,0,z,1.12,1.19);
  for(const [y,r,h,col] of [[.06,.327,.119,iron],[.29,.153,.438,red],[.566,.312,.125,'#87233b'],
    [.974,.306,.795,red],[1.37,.337,.059,'#92143c'],[1.42,.353,.062,red]])rod(x,y,z,r,h,col);
  const top=mesh(fixed,new T.SphereGeometry(.327,32,12,0,Math.PI*2,0,Math.PI/2),red,x,1.436,z);
  top.scale.y=.44;
  const label=enamel(384,448,(c,w,h)=>{
    c.fillStyle='#b12e31';c.fillRect(0,0,w,h);
    letter(c,'〒',192,117,124,cream);
    letter(c,'海 岬 郵 便',192,194,53,cream,'serif');
    c.fillStyle=cream;c.fillRect(39,229,306,191);
    letter(c,'POST  04',192,295,47,iron,'monospace');
    letter(c,'白 灯 塔',192,377,57,teal);
  });
  for(const s of [-1,1]){
    box(x,.954,z+s*.29,.38,.437,.062,red);
    panel(x,.954,z+s*.322,.339,.396,label,s>0?0:Math.PI);
    box(x,1.257,z+s*.289,.394,.112,.127,iron);
    box(x,1.322,z+s*.31,.436,.044,.153,red);
    box(x,1.186,z+s*.321,.398,.026,.091,rope);
  }
}
function flowers({box,mesh,fixed,shadow}){
  const r=seeded(192),leaf=new T.IcosahedronGeometry(1,0);
  for(const [x,z,len] of [[-1.61,4.59,1.68],[1.68,6.97,1.93],[1.68,1.42,1.47],[-1.65,-.163,1.82],[-3.22,-3.94,2.19],[2.86,-9.8,1.47]]){
    shadow(x,0,z,1.613,len*1.7);
    box(x,.153,z,.577,.306,len,wood);
    for(const y of [.091,.311])box(x,y,z,.604,.06,len+.04,rope);
    for(let j=0;j<len*17;j++){
      const px=x+(r()-.5)*.43,pz=z+(r()-.5)*len;
      const h=.371+r()*.163;
      for(let i=0;i<2;i++){
        const m=mesh(fixed,leaf,i?'#1c6660':'#3d874d',px+.072*i,h-.06*i,pz);
        m.scale.set(.172,.155,.193);
      }
      const col=['#ffd84e','#f49db5','#ffedcf','#e96272'][Math.floor(r()*4)];
      for(let i=0;i<5;i++){
        const a=i*1.257;
        const m=mesh(fixed,leaf,col,px+.067*Math.cos(a),h+.16,pz+.067*Math.sin(a));
        m.scale.set(.061,.047,.062);
      }
      mesh(fixed,leaf,'#ffac31',px,h+.19,pz).scale.setScalar(.048);
    }
  }
}

export function buildPier(scene){
  const kit=createKit(),{mesh,fixed,box,rod,lit,shadow,panel,up,turn,cable,glow}=kit;
  const lamp=lit('#ffdb79'),halo=glow('#ff9243',.365);
  box(0,-.926,-6.606,7.69,1.84,8.212,'#725d6b');
  for(let i=0;i<9;i++)for(let j=0;j<9;j++){
    const x=(i-4)*.853,z=(j-4)*.911-6.606;
    box(x,-.056,z,.845,.11,.901,(i*j)%3?'#bd8e79':'#b68974');
  }
  const path=new T.MeshLambertMaterial({map:print(640,2048,boards)});
  box(0,-.164,4.445,4.05,.317,13.889,wood);
  panel(0,0,4.445,4.05,13.889,path,0,up);
  for(const s of [-1,1]){
    box(s*1.931,.026,4.445,.117,.056,13.889,rope);
    for(let j=0;j<=7;j++){
      const z=-2.438+j*1.958,x=s*1.938;
      rod(x,-.37,z,.106,2.72,wood);
      rod(x,.924,z,.127,.112,iron);
      for(let k=0;k<3;k++)rod(x,.718+k*.046,z,.115,.039,rope);
      const litHere=(j+(s===1?0:1))%3===0;
      if(litHere){
        rod(x,1.121,z,.099,.296,lamp);
        rod(x,1.286,z,.127,.057,iron);
        panel(x,1.134,z,1.398,1.398,halo);
        panel(x,.013,z,2.771,2.653,halo,0,up);
      }
      if(j!==7)for(const y of [.379,.747])cable([[x,y,z],[x,y-.19,z+.979],[x,y,z+1.958]],.024,rope);
    }
  }
  for(let i=0;i<3;i++){
    const along=i===2;
    const x=along?0:i?3.727:-3.727,z=along?-10.614:-6.576;
    const beam=(a,y,w,h,d,col)=>box(x+(along?a:0),y,z+(along?0:a),along?w:d,h,along?d:w,col);
    for(const y of [.13,.554,.953])beam(0,y,along?7.53:8.12,.046,.062,y<.8?iron:rope);
    for(let j=-4;j<=4;j++)beam(j*(along?.93:1),.524,.07,1.033,.069,iron);
  }
  // A mooring light in a protective brass cage.
  const x=2.99,z=-2.48;
  shadow(x,0,z,1.44,1.385);
  for(const [y,r,h,c] of [[.076,.325,.16,iron],[.556,.157,.98,teal],[.9,.199,.093,rope],[1.063,.29,.131,iron],
    [1.34,.209,.436,lamp],[1.583,.299,.073,red],[1.667,.091,.126,rope]])rod(x,y,z,r,h,c);
  for(let i=0;i<8;i++)rod(x+.223*Math.cos(i*.7854),1.34,z+.223*Math.sin(i*.7854),.013,.462,iron);
  const aura=panel(x-.252,1.343,z,1.948,1.951,glow('#ff8a38',.29),-turn);
  const sign=enamel(512,180,(c,w,h)=>{
    c.fillStyle='#224156';c.fillRect(0,0,w,h);
    letter(c,'星  砂  丸',256,87,75,cream,'serif');
    letter(c,'SIGNAL   /   604',256,152,42,'#feca72','monospace');
  });
  box(x-.21,.649,z,.081,.326,.962,iron);
  panel(x-.254,.649,z,.904,.307,sign,-turn);
  for(const side of [-1,1]){
    box(side*2.922,.449,-2.588,1.857,.078,.104,iron);
    for(const dx of [2.08,2.83,3.68])rod(dx*side,.338,-2.588,.061,.698,iron);
    for(const a of [2.49,3.2]){
      mesh(fixed,new T.TorusGeometry(.253,.074,7,24),side>0?red:cream,side*a,.468,-2.462);
    }
  }
  postbox(kit);flowers(kit);
  // Exposed basalt, tide marks and patches of foam against the pilings.
  const r=seeded(841),rock=new T.IcosahedronGeometry(1,0);
  // The ocean is a shader on the background, so truncate the rock mesh
  // here rather than letting the underside hang below the waterline.
  const verts=rock.attributes.position;
  for(let i=0;i<verts.count;i++)verts.setY(i,Math.max(-.04,verts.getY(i)));
  const foam=new T.MeshBasicMaterial({map:print(384,192,(c,w,h)=>{
    for(let i=0;i<980;i++){
      const px=r()-.5,py=r()-.5;
      if(Math.hypot(px,py)>.45)continue;
      c.fillStyle=r()>.58?'#fff7c977':'#19556775';
      c.fillRect((px+.5)*w,(py+.5)*h,3+r()*24,1+r()*5);
    }
  }),transparent:true,depthWrite:false});
  for(let i=0;i<114;i++){
    const group=i%3;
    const x=group===0?-3-r()*4:group===1?-3+r()*6:-3-r()*2;
    const z=group===0?-13+r()*11:group===1?-11-r()*2:-2+r()*15;
    const m=mesh(fixed,rock,['#3f4562','#70596a','#504a67'][group],x,-1.66,z);
    m.scale.set(.26+r(),.27+r()**2*1.19,.435+r()*.898);m.rotation.y=r()*5;
    if(!(i%4))panel(x,-1.697,z,4.31,3.07,foam,0,up);
  }
  // Distant breakwaters leave an open horizon between the boat and the sun.
  for(const [cx,cz,side] of [[-22,-16,1],[25,-12,-1],[7,29,-1],[-18,19,1]]){
    box(cx,-1.037,cz,5.63,1.972,15.447,'#47415c');
    for(let i=0;i<39;i++){
      const m=mesh(fixed,rock,i%2?'#504569':'#594f71',cx+(r()-.5)*7,-1.58,cz+r()*15-7);
      m.scale.set(1.57,1.16+r()*1.26,1.72);
    }
    for(let i=0;i<11;i++){
      const px=cx+side*r()*1.676,pz=cz+(i-5)*1.32,h=1.217+r()*2;
      box(px,h/2-.158,pz,2.17,h-.466,1.4,i%2?'#cc8165':'#936781');
      for(const s of [-1,1])box(px,h-.267,pz+s*.414,2.58,.153,1.016,iron).rotation.x=s*.459;
      for(const s of [-1,1])box(px+side*1.093,h-.978,pz+s*.287,.04,.476,.394,i%3?lamp:iron);
    }
  }
  kit.bake();scene.add(fixed);
  return at=>{aura.material.opacity=.26+.37*Math.sin(at*Math.PI);};
}
