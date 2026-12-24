import * as T from 'three';
import { batch } from './kit.js';
import { print } from './prints.js';
import { seatX, dishAt } from './sobaMenu.js';

const tau=Math.PI*2;
const navy='#263253', gold='#f9bc60', cream='#fff3d3';

// One shared porcelain wrap and three bowls of broth. The surface details
// are painted once; only the garnishes that break the silhouette need depth.
function lacquer(ctx){
  const rect=(y,h,color)=>{ctx.fillStyle=color;ctx.fillRect(0,y,1536,h);};
  rect(0,416,cream);
  for(const y of [37,47,92,117,373,402])rect(y,5,navy);
  for(const y of [79,101,128,356,387])rect(y,6,gold);
  rect(136,217,navy);
  ctx.save();
  ctx.beginPath();ctx.rect(0,144,1536,201);ctx.clip();
  for(let j=0;j<7;j++)for(let i=-1;i<=16;i++){
    const x=i*96+j%2*48,y=210+j*36;
    for(let k=0;k<4;k++){
      ctx.beginPath();ctx.arc(x,y,66-14*k,Math.PI,tau);
      ctx.fillStyle=navy;ctx.fill();
      ctx.lineWidth=4;ctx.strokeStyle=k?'#516588':'#8392a5';ctx.stroke();
    }
  }
  for(const x of [256,768,1280]){
    for(const [r,color] of [[100,navy],[94,gold],[89,cream],[83,'#b7283a']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,245,r,0,tau);ctx.fill();
    }
    ctx.fillStyle=cream;ctx.textAlign='center';ctx.font='900 124px serif';
    ctx.fillText('夜',x,286,130);
  }
  ctx.restore();
}

function broth(c,index){
  let seed=518+index;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  c.save();
  c.translate(256+index*512,672);c.scale(1.55,1.55);
  c.beginPath();c.arc(0,0,165,0,tau);c.clip();
  const soup=c.createRadialGradient(-11,17,25,0,0,164);
  soup.addColorStop(0,'#efa74a');soup.addColorStop(.81,'#a04521');soup.addColorStop(1,'#491d24');
  c.fillStyle=soup;c.fill();
  // Staggered bunches of buckwheat noodles peeking out of the stock.
  c.lineCap='round';
  for(let i=0;i<14;i++){
    c.save();c.rotate(i*2.4+index);
    c.translate(random()*100-50,36+random()*91);
    for(let j=-2;j<=2;j++){
      c.beginPath();c.moveTo(-100,j*9);
      c.bezierCurveTo(-27,91-j*5,4,j*11-94,107,8+j*7);
      for(const [w,color] of [[9,'#7f3118'],[6,'#ecb05d'],[2,'#ffe3a4']]){
        c.strokeStyle=color;c.lineWidth=w;c.stroke();
      }
    }
    c.restore();
  }
  c.fillStyle='#a0381261';c.fillRect(-165,-165,330,330);
  for(let i=0;i<100;i++){
    const x=random()*320-160,z=random()*320-160;
    c.beginPath();c.arc(x,z,1+random()*4,0,tau);
    c.fillStyle='#ffb83a99';c.fill();c.strokeStyle='#fff4abc2';c.lineWidth=.9;c.stroke();
  }
  for(const a of [-.54,.7,2.7]){
    c.strokeStyle=cream;c.lineWidth=2.4;
    c.beginPath();c.arc(0,0,155,a,a+.28);c.stroke();
  }
  // Contact tint underneath the egg, battered prawns or fried tofu.
  const shadows=[[-26,18,84],[-1,6,98],[-38,12,109]];
  const [x,z,r]=shadows[index],shade=c.createRadialGradient(x,z,r*.5,x,z,r);
  shade.addColorStop(0,'#47111ae6');shade.addColorStop(1,'#61150e00');
  c.fillStyle=shade;c.fillRect(-165,-165,330,330);
  c.restore();
}

// All coordinates are in millimetres relative to the foot of the bowl.
function serving(kit,index,glaze,food){
  const bowl=new T.Group();
  function shape(geometry,x,y,z,color){
    if(!color)return kit.mesh(bowl,geometry,glaze,x,y,z);
    // Bake warm overhead and cool rim light into one vertex palette so all
    // colours, even the highlights, can share a single mesh after batching.
    const normal=geometry.attributes.normal,colors=[],tint=new T.Color(color);
    for(let i=0;i<normal.count;i++){
      const brightness=.65+.35*normal.getY(i)-.18*normal.getX(i)+.10*normal.getZ(i);
      colors.push(tint.r*brightness,tint.g*brightness,tint.b*brightness);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return kit.mesh(bowl,geometry,food,x,y,z);
  }
  function oval(x,y,z,w,h,d,color,n=10){
    const egg=shape(new T.SphereGeometry(1,n,Math.max(4,n/2)),x,y,z,color);
    egg.scale.set(w,h,d);return egg;
  }
  function strand(points,r,color){
    const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    shape(new T.TubeGeometry(line,points.length*2,r,5,false),0,0,0,color);
  }
  const profile=[[74,0,412],[79,3,397],[80,12,373],[95,22,362],[132,61,278],
    [159,111,170],[176,141,102],[176,145,86],[171,147,74],[166,145,65],[155,121,4]];
  const wall=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),48,-Math.PI);
  const uv=wall.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,1-profile[i%profile.length][2]/928);
  shape(wall,0,0,0);
  const stock=new T.CircleGeometry(162,48);
  const st=stock.attributes.uv;
  for(let i=0;i<st.count;i++)st.setXY(i,(index*512+6+500*st.getX(i))/1536,(6+500*st.getY(i))/928);
  shape(stock,0,134,0).rotation.x=-Math.PI/2;

  // Scallion rings, some edge-on. A few strands sit above the liquid.
  for(let i=0;i<12;i++){
    const x=85+Math.cos(i*2.4)*Math.sqrt(i)*11;
    const z=(index===2?51:24)+Math.sin(i*2.4)*Math.sqrt(i)*12;
    const ring=shape(new T.TorusGeometry(7+i%4,3.3,4,9),x,140+i%3*3,z,
      ['#ceef70','#89c946','#479444'][i%3]);
    ring.rotation.set(1.41+.4*Math.cos(i),.45*Math.sin(i),i);
    ring.scale.x=1.27;
  }
  for(let i=0;i<4;i++){
    const z=70+i*9;
    strand([[-98+i*6,126,z-15],[-50,139-i,z+23-i*3],[10,140,z-4],
      [56,137+i,z-6],[81,129,z+18]],3.5,'#ffce7f');
  }

  if(index===0){
    for(let i=0;i<2;i++){
      const sheet=shape(new T.BoxGeometry(77,104,3),-68+54*i,156,-74-12*i,'#214444');
      sheet.rotation.set(-.44,.42-i*.58,.36-i*.53);
      for(let j=0;j<5;j++){
        const stripe=shape(new T.BoxGeometry(2+j%2,27+20*Math.cos(j*4),1),0,0,0,'#39807a');
        stripe.position.set(j*14-29,12+12*Math.sin(j*9),1.8).applyEuler(sheet.rotation).add(sheet.position);
        stripe.rotation.copy(sheet.rotation);
      }
    }
    const white=new T.SphereGeometry(1,32,10);
    const pos=white.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getX(i),pos.getZ(i)),r=1+.066*Math.sin(a*5)+.038*Math.cos(a*8);
      pos.setXYZ(i,pos.getX(i)*r,pos.getY(i),pos.getZ(i)*r);
    }
    shape(white,-26,140,18,'#fff6dc').scale.set(74,17,60);
    oval(-27,154,13,39,26,38,'#ff9912',20);
    oval(-43,175,24,10,3,6,'#fffbe0').rotation.x=.23;
    oval(-28,178,29,4,1.7,3,'#fffada');
  }else if(index===1){
    // Twin prawns in a craggy batter, with upright split tails.
    for(let i=0;i<2;i++){
      const x=-86+i*64,z=12+i*51;
      const at=(t,d=0)=>[x+103*t+d*.82,145+51*t,z-143*t+d*.58];
      strand([at(0),at(.3),at(.66),at(.93)],28,'#f69830');
      for(let j=0;j<32;j++){
        const t=j/34,angle=1.92*(2*((j*.618+i*.3)%1)-1);
        const [a,h,b]=at(t,26*Math.sin(angle));
        const r=10+4*Math.sin(j*4);
        oval(a,h+25*Math.cos(angle),b,r,10,r+3,j%3?'#ffc14d':'#ffe08b',6);
      }
      const [a,h,b]=at(.97);
      oval(a,h,b,14,12,14,'#ec5424');
      for(const s of [-1,1]){
        const tail=oval(a+9+s*11,h+21,b-10,10,30,9,'#ff5730');
        tail.rotation.set(-.42,-.5,-.38*s-.36);
      }
    }
    // Scalloped fish cake with a pink spiral.
    const cake=new T.CylinderGeometry(33,33,14,36);
    const p=cake.attributes.position;
    for(let i=0;i<p.count;i++){
      const r=1+.068*Math.sin(12*Math.atan2(p.getX(i),p.getZ(i)));
      p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r);
    }
    shape(cake,-55,144,85,'#fff6e3');
    strand(Array.from({length:22},(_,i)=>[-55+Math.sin(i*.6)*i*1.2,152,85+Math.cos(i*.6)*i*1.2]),3.6,'#ff6f89');
  }else{
    for(let j=0;j<2;j++){
      const puff=new T.BoxGeometry(122,26,76,10,3,8);
      const pos=puff.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const inset=Math.abs(x)>60&&Math.abs(z)>37;
        pos.setXYZ(i,inset?x*.94:x,y+1.8*Math.cos(x*.6+z*.18),inset?z*.91:z);
      }
      const tofu=shape(puff,-40+j*13,146+j*14,-31+j*71,'#f29a37');
      tofu.rotation.set(.13,.33+j*.09,.025);
      const colors=tofu.geometry.attributes.color;
      for(let i=0;i<colors.count;i++){
        const f=.81+.38*Math.sin(i*2.32)*Math.sin(i*9.37);
        colors.setXYZ(i,colors.getX(i),colors.getY(i)*f,colors.getZ(i)*f);
      }
      for(let i=0;i<17;i++){
        const sesame=oval(0,0,0,4,1.5,2,i%4?'#ffe9ad':'#984329',6);
        sesame.position.set(i*37%106-50,13.2,i*13%58-31).applyEuler(tofu.rotation).add(tofu.position);
        sesame.rotation.y=i;
      }
    }
    for(let i=0;i<13;i++){
      const x=56+Math.sin(i*2.4)*41,z=-55+Math.cos(i*2.4)*36;
      oval(x,147+i%3*6,z,14,8,33,['#2e8245','#78ab32','#38733e'][i%3],8).rotation.set(.23,i*.76,.41);
    }
    for(let i=0;i<3;i++)strand([[26,159,-71],[59,174,-40-i*7],[84,163,-60+i*12]],2,'#ed4226');
  }
  batch(bowl);
  bowl.scale.setScalar(.001);
  return bowl;
}

export function buildBowls(kit,scene){
  const glaze=new T.MeshBasicMaterial({map:print(1536,928,c=>{
    lacquer(c);
    for(let i=0;i<3;i++)broth(c,i);
  })});
  const food=new T.MeshBasicMaterial({vertexColors:true});
  const bowls=seatX.map((x,i)=>{
    kit.shadow(x,.9255,.22,.48,.41);
    const bowl=serving(kit,i,glaze,food);
    scene.add(bowl);
    return bowl;
  });
  function set(index,seat){
    seatX.forEach((x,i)=>bowls[dishAt(index,seat,i)].position.set(x,.932,.22));
  }
  set(0,1);
  return {set};
}
