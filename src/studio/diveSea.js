import * as T from 'three';
import { ease, range } from './diveLayout.js';
import { seeded } from './coastSky.js';
import { createKit } from './kit.js';
import { loft } from './loft.js';
import { print } from './prints.js';
import { jellyfish } from './reefJelly.js';
import { scatter, fronds, shoals } from './reefGarden.js';

const {sin,cos,PI}=Math,tau=PI*2;

// Project the shell plates down onto the dome instead of stretching them
// along the UV seam at the top of a sphere.
function mosaic(shell){
  return new T.MeshLambertMaterial({map:print(512,512,(c,w,h)=>{
    const rand=seeded(209),r=shell?66:19;
    c.fillStyle=shell?'#edb767':'#bee6ad';c.fillRect(0,0,w,h);
    c.translate(256,256);c.lineJoin='round';
    for(let j=-12;j<=12;j++)for(let i=-11;i<=11;i++){
      const x=(i+(j%2)*.5)*1.732*r,y=j*1.5*r;
      if(Math.abs(x)>320||Math.abs(y)>320)continue;
      const col=shell?['#386a4e','#9b5e36','#346647','#636739']:['#4d9166','#6cb785','#5eaa74','#aace7e'];
      c.fillStyle=col[Math.floor(rand()*col.length)];
      c.beginPath();
      for(let k=0;k<6;k++)c.lineTo(x+sin(k*tau/6)*r*.94,y+cos(k*tau/6)*r*.94);
      c.closePath();c.fill();
      if(!shell)continue;
      c.lineWidth=5;c.strokeStyle='#412b1a';c.stroke();
      for(let m=0;m<23;m++){
        const a=rand()*tau;
        c.strokeStyle='#ffe38c66';c.lineWidth=rand()*3;
        c.beginPath();c.moveTo(x+sin(a)*22,y+cos(a)*22);
        c.lineTo(x+sin(a)*51,y+cos(a)*51);c.stroke();
      }
    }
    if(shell){
      c.strokeStyle='#edc575';c.lineWidth=11;
      c.beginPath();c.arc(0,0,246,0,tau);c.stroke();
    }
  })});
}
function turtle(parent){
  const k=createKit(),{mesh,fixed,cable,lit}=k;
  const body=new T.Group(),fins=[];
  const skin=mosaic(false),carapace=mosaic(true);
  const round=new T.SphereGeometry(1,28,16);
  function oval(x,y,z,w,h,d,mat,geo=round){
    const o=mesh(fixed,geo,mat,x,y,z);o.scale.set(w,h,d);return o;
  }
  const shell=new T.SphereGeometry(1,48,18,0,tau,0,PI/2);
  const {position,uv}=shell.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),.5+.5*position.getZ(i));
  oval(-.2,0,0,1.98,.92,1.58,carapace,shell);
  oval(-.2,-.04,0,2,.214,1.59,'#dcb468');
  oval(-.16,-.135,0,1.873,.354,1.493,'#ffe5ac');
  oval(1.44,.065,0,.76,.39,.465,'#76ab77');
  oval(2.084,.242,0,.699,.545,.595,skin);
  oval(2.196,.043,0,.619,.351,.541,'#ffeeac');
  const eye=lit('#062133'),white=lit('#fffde4');
  for(const s of [-1,1]){
    oval(2.378,.32,.472*s,.196,.214,.102,'#dfb767');
    oval(2.404,.33,.509*s,.161,.179,.096,eye);
    oval(2.435,.407,.588*s,.053,.053,.042,white);
    oval(2.729,.264,.143*s,.039,.042,.038,eye);
    cable([[2.328,.109,.52*s],[2.52,.05,.46*s],[2.739,-.022,.246*s],[2.794,-.039,0]],.018,'#4b4128');
    for(const front of [true,false]){
      const g=front?
        [[0,0,.13,.178,0],[.51,.29,.18,.443,0],[1.32,.297,.142,.528,-.088],[2.04,-.004,.092,.352,-.226],[2.71,-.71,.009,.012,-.26]]:
        [[0,0,.07,.136,0],[.24,-.21,.12,.512,0],[.86,-.495,.112,.44,.046],[1.19,-.96,.014,.024,-.104]];
      const fin=mesh(body,loft(g,s,14),skin,front?1:-1.29,-.122,s*(front?.794:.658));
      fins.push({fin,s,front});
    }
  }
  k.bake(8);body.add(fixed);parent.add(body);
  return a=>{
    body.position.set(-.472+4.12*sin(a*.63),35.97+.337*sin(a*2),-10.47+.97*sin(a));
    body.rotation.set(.564+.128*sin(a),-.665+.41*sin(a),.107+.133*sin(a*2),'YXZ');
    for(const {fin,s,front} of fins){
      fin.rotation.x=s*(front?.366*sin(a*3+.29):-.17*sin(a*3));
      fin.rotation.y=s*(front?.212*cos(a*3):.137);
    }
  };
}

// Keep the three depth bands separately cullable during the descent.
function cliffs(root,y,deep){
  const rand=seeded(109+y),rocks=[],fans=[],leaves=[],shelves=[],ridge=[];
  function ledge(x,h,z,r){
    const dye=['#1f4260','#185366','#24526b','#185177'][rocks.length%4];
    rocks.push([x,h-2.39*r,z,1.59*r,2.81*r,1.51*r,dye,rand()*.82]);
    for(let i=0;i<8;i++){
      const a=2.4*i,u=x+cos(a)*r*.83,v=z+sin(a)*r*.83;
      const b=h-r*.631,w=r*(.231+rand()*.29);
      rocks.push([u,b,v,w,w*1.39,w,dye,a]);
      const p=.63+rand();
      if(i%3===0)fans.push([u,b+.37*w,v,p*1.42,p*1.52,p,i%2?'#ff703f':'#ff3e8a',rand()-.35]);
      else leaves.push([u,b+.11*w,v,p,p*2,p,i%2?'#47dccb':'#5ea38a',a]);
      for(let j=0;j<4;j++){
        const f=(.414+rand())*w;
        shelves.push([u+.39*w*cos(j*1.63),b+j*.102,v+.39*w*sin(j*1.63),f,f*.164,f,i%2?'#fe9077':'#ca65cd',j,.23]);
      }
    }
  }
  for(const s of [-1,1]){
    ledge(s*(deep&&s>0?5.81:4.91),y+(s>0?.92:-.16),-6.88,1.83);
    ledge(s*6.34,y+2.67,-2,1.651);
    ledge(s*8.76,y+2.31,3.84,2.612);
    if(!deep)ledge(s*9.122,y+5.41,-13.01,3.593);
    for(let i=0;i<25;i++){
      const x=s*(8.1+rand()*35),z=-20-rand()*22;
      ridge.push([x,y-12,z,2+rand()*5,13+rand()*14,5,'#15365a',rand()*tau]);
    }
  }
  if(deep){
    for(let i=0;i<82;i++)rocks.push([(rand()-.5)*56,y-7.5+rand()*3,-rand()*14,5,3.1,4,'#215668',rand()]);
  }
  // Distant pinnacles span several levels. Dissolve those batches in
  // the haze separately, keeping the nearby plants and ledges opaque.
  const far=new T.Group(),stone=new T.DodecahedronGeometry(1);
  scatter(far,stone,ridge);
  for(const part of far.children)part.material.transparent=true;
  root.add(far);
  scatter(root,stone,rocks);
  scatter(root,fronds('kelp'),leaves);
  scatter(root,fronds('coral'),fans);
  scatter(root,new T.SphereGeometry(1,9,5),shelves);
  return visibility=>{
    far.visible=visibility>0;
    for(const part of far.children)part.material.opacity=visibility;
  };
}

export function diveSea(world){
  const zones=[new T.Group(),new T.Group(),new T.Group()];
  world.add(...zones);
  const bank=cliffs(zones[0],0,true);
  const cave=cliffs(zones[1],22,false);
  const reef=cliffs(zones[2],34,false);
  const paddle=turtle(zones[2]);
  const bloom=jellyfish(zones[1],[
    [-4.61,24.76,-12,.8],[1.3,25.51,-8.8,1.27],[-2.62,22,-8.8,.67],
    [4,24,-12,.93],[3.01,22.81,-8,.78],[.491,23.012,-7,.51],[-2.71,27.8,-9,.83],[-1.37,24.21,-9.46,1.48]
  ]);
  const shallow=new T.Group();shallow.position.y=34;zones[2].add(shallow);
  const fish=shoals(shallow),silver=shoals(zones[0],true);
  return (t,d)=>{
    zones[2].visible=d<.61;
    zones[1].visible=d<.94;
    zones[0].visible=d>.165;
    bank(ease(range(d,.165,.37)));
    cave(1-ease(range(d,.634,.94)));
    reef(1-ease(range(d,.36,.61)));
    if(zones[2].visible){paddle(t);fish(t);}
    if(zones[1].visible)bloom.swim(t,.54);
    if(zones[0].visible)silver(t);
  };
}
