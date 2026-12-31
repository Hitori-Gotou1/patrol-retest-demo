import * as T from 'three';
import { createKit } from './kit.js';
import { enamel, letter, cream } from './coastArt.js';
import { arrival } from './moonLayout.js';

const {sin,cos,PI}=Math;
const sea='#106167',trim='#dc9145',gold='#ffcc79',wood='#7f4032',night='#182037',velvet='#aa3949';

function carpet(c,w,h){
  c.fillStyle='#8f283f';c.fillRect(0,0,w,h);
  for(const [x,b] of [[9,6],[24,3],[51,4],[62,2]]){
    c.fillStyle='#f6b868';c.fillRect(x,0,b,h);c.fillRect(w-x-b,0,b,h);
  }
  for(let i=0;i<39;i++){
    c.save();c.translate(w/2,h*i/38);c.rotate(PI/4);
    c.fillStyle='#bb5654';c.fillRect(-24,-24,48,48);
    c.fillStyle='#ffca7a';c.fillRect(-7,-7,14,14);c.restore();
    for(const x of [38,91,w-38,w-91]){
      c.fillStyle=x===38||x===w-38?'#d5895d':'#bb5654';c.fillRect(x-5,h*i/38-4,10,9);
    }
  }
}

function diagram(c,w,h){
  c.fillStyle='#102642';c.fillRect(0,0,w,h);
  c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(10,10,w-20,h-20);
  letter(c,'✦　星 海 列 車　✦',w/2,96,64,cream,'serif');
  c.fillStyle='#62ceb8';c.fillRect(139,182,742,10);
  for(const [i,name] of ['海月駅','星門','雲海','星見台'].entries()){
    const x=140+i*248;
    c.fillStyle=i===3?'#ffb95c':cream;
    c.beginPath();c.arc(x,187,20,0,PI*2);c.fill();
    letter(c,name,x,280,46,cream,'serif');
  }
  letter(c,'K U R A G E      •      0 9      •      H O S H I M I D A I',w/2,359,22,gold);
}
function doors(scene,lamp){
  const panels=[-1,1].map(s=>{
    const k=createKit(),{fixed,box}=k;
    box(1.45,.375,0,.111,.75,.983,sea);
    box(1.45,2.417,0,.111,.29,.983,sea);
    for(const z of [-.446,.446]){
      box(1.45,1.41,z,.11,1.97,.099,sea);
      box(1.45,1.466,z*.88,.074,1.644,.033,trim);
    }
    for(const [y,ink] of [[.153,trim],[.644,gold],[.748,trim],[2.26,trim],[2.39,lamp]]){
      box(1.45,y,0,.131,.042,.979,ink);
    }
    box(1.375,1.188,-s*.443,.036,.321,.049,gold);
    k.bake();scene.add(fixed);return fixed;
  });
  return open=>panels.forEach((p,i)=>{p.position.z=(i?1:-1)*(.497+open*.996);});
}

export function carriage(scene){
  const k=createKit(),{fixed,box,rod,mesh,panel,cable,lit,glow,up,turn,shadow}=k;
  const lamp=lit(cream),warm=new T.Color('#ffeabd'),ice=new T.Color('#73eaff');
  const light=glow(cream,.347),bead=new T.SphereGeometry(1,16,10);
  const slide=doors(scene,lamp);
  const amber=new T.PointLight(cream,5.6,8,1.55);amber.position.set(0,2,-2.43);scene.add(amber);
  box(0,-.267,0,2.95,.48,11.91,night);
  for(let i=-7;i<=7;i++)box(i*.194,-.035,0,.191,.067,11.88,i%2?wood:'#934d38');
  panel(0,.003,0,1.25,11.68,enamel(256,2048,carpet),0,up);
  for(const s of [-1,1]){
    const x=s*1.444;
    for(const d of [-1,1]){
      const z=3.485*d;
      box(x,.38,z,.143,.76,4.964,sea);
      box(x,2.433,z,.135,.294,4.964,sea);
      for(const y of [.18,.61,.756,2.29,2.547])box(x,y,z,.175,.039,4.963,trim);
      box(x,.423,z,.156,.157,4.962,'#ffd78f');
      box(x-s*.09,.8,z,.234,.073,4.964,wood);
      box(x-s*.097,.849,z,.224,.024,4.964,gold);
      for(const q of [1,3.78,5.91]){
        box(x,1.286,d*q,.147,2.57,.141,sea);
        for(const a of [-1,1])box(x+s*.078*a,1.502,d*q,.023,1.68,.063,trim);
      }
      const cx=s*1.151,cz=d*2.608;
      shadow(cx,.004,cz,1.42,3.97);
      box(cx,.212,cz,.561,.4,2.74,wood);
      box(cx,.414,cz,.576,.037,2.719,trim);
      box(cx,.473,cz,.578,.108,2.716,velvet);
      box(s*1.343,.72,cz,.123,.55,2.72,velvet);
      for(let i=-4;i<=4;i++){
        const p=cz+i*.299;
        box(s*1.306,.77,p,.117,.442,.279,'#c34252').rotation.z=-s*.12;
        mesh(fixed,bead,trim,s*1.238,.765,p).scale.setScalar(.018);
      }
      for(const a of [-1,1]){
        box(cx,.461,cz+a*1.369,.586,.463,.072,sea);
        box(cx,.707,cz+a*1.369,.599,.063,.104,trim);
      }
      const rail=rod(s*.898,2.51,z,.023,4.79,trim);
      rail.rotation.x=turn;
      for(let i=0;i<5;i++){
        const p=d*(1.54+i*.69);
        box(s*.898,2.373,p,.052,.257,.027,wood);
        mesh(fixed,new T.TorusGeometry(.087,.016,6,18),gold,s*.898,2.173,p).rotation.y=s*.89;
      }
    }
    box(x,2.585,0,.18,.114,11.994,sea);
    box(x-s*.096,2.57,0,.019,.035,11.99,lamp);
    box(s*.66,3.032,0,.046,.072,11.94,trim);
    box(s*.634,3.016,0,.02,.059,11.94,lamp);
  }
  for(const z of [-5.934,-3.78,-1,1,3.78,5.934]){
    for(const [r,h,d,ink] of [[1.444,.915,.068,sea],[1.405,.838,.022,gold]]){
      cable(Array.from({length:17},(_,i)=>[r*cos(i*PI/16),2.294+h*sin(i*PI/16),z]),d,ink);
    }
    for(const s of [-1,1]){
      const x=s*1.26;
      rod(x,2.224,z,.096,.39,trim);
      rod(x,2.221,z,.101,.294,lamp);
      box(x,2.422,z,.251,.046,.235,sea);
      panel(x,2.18,z+.103,1.15,1.15,light);
      panel(x,2.18,z-.103,1.15,1.15,light,PI);
    }
    rod(0,2.963,z,.033,.308,trim);
    mesh(fixed,bead,lamp,0,2.855,z).scale.set(.138,.172,.138);
    rod(0,2.874,z,.141,.024,trim);
    panel(0,2.843,z+.141,1.12,1.12,light);
  }
  box(0,.347,-5.91,2.84,.694,.136,sea);
  box(0,.692,-5.835,2.83,.092,.297,wood);
  for(const y of [.61,.742])box(0,y,-5.813,2.82,.029,.289,trim);
  box(0,1.332,5.896,2.87,2.665,.174,sea);
  box(0,1.037,5.78,1.169,2.07,.097,wood);
  for(const x of [-.55,.55])box(x,1,5.708,.04,1.995,.049,trim);
  rod(0,1.236,5.679,.364,.085,trim).rotation.x=turn;
  rod(0,1.236,5.612,.319,.076,lit('#67acca')).rotation.x=turn;
  panel(0,2.206,5.636,1.838,.745,enamel(1024,408,diagram),PI);
  box(-1.44,1.212,0,.091,2.47,.42,sea);
  box(-1.44,.388,0,.132,.772,2.05,sea);
  box(-1.343,1.416,0,.118,.552,.257,wood);
  rod(-1.249,1.436,0,.091,.255,lamp);
  rod(-1.236,1.212,0,.021,.227,trim);
  // The driver's brass pedestal leaves a walkable lane on either side.
  shadow(0,.004,-3.17,1.21,1.47);
  for(const [y,r,h,ink] of [[.06,.224,.12,sea],[.136,.193,.04,gold],[.547,.148,.84,sea],[.94,.17,.063,trim],[1,.221,.136,wood],[1.063,.227,.028,gold]]){
    rod(0,y,-3.17,r,h,ink);
  }
  const handle=new T.Group();handle.position.set(0,1.064,-3.17);scene.add(handle);
  rod(0,.121,0,.035,.278,trim,handle);
  mesh(handle,bead,lamp,0,.237,0).scale.setScalar(.104);
  rod(0,.235,0,.109,.022,trim,handle);
  panel(0,.237,.106,.811,.811,light,0,0,handle);
  panel(0,.981,-2.946,.381,.132,enamel(384,136,(c,w,h)=>{
    c.fillStyle=night;c.fillRect(0,0,w,h);letter(c,'✦ 発 車 ✦',192,96,67,cream,'serif');
  }));
  k.bake(10);scene.add(fixed);
  return (open,look,t)=>{
    slide(open);
    lamp.color.lerpColors(warm,ice,look);
    amber.color.copy(lamp.color);light.color.copy(lamp.color);amber.intensity=5.6-look*3.6;
    handle.rotation.x=.458-.91*Math.min(1,t*26,Math.max(0,arrival-t)*24);
  };
}
