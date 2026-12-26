import { paintAlley } from './alley.js';
import * as T from 'three';
import { createKit } from './kit.js';
import { print } from './prints.js';
import { buildVenueFront } from './venueFront.js';
import { buildDrink } from './streetDrinks.js';
import { buildRecordShop } from './recordShop.js';
import { insideShop } from './streetLayout.js';
import { buildTurntable } from './turntable.js';
import { createShutters } from './shutters.js';
import { buildBowls } from './sobaBowls.js';
import { buildSteam } from './sobaSteam.js';
import { buildSobaShop } from './sobaShop.js';
import { buildRailway } from './railway.js';
import { buildRoad } from './pavement.js';

export { prepare } from './recordShop.js';

// A continuous skyline behind the modelled block, including the vanishing
// point under the tracks. The lane, viaduct and roofs occlude it naturally.
function skyline(c,w,h){
  let seed=194;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const rect=(x,y,width,height,fill)=>{c.fillStyle=fill;c.fillRect(x,y,width,height);};
  const sky=c.createLinearGradient(0,0,0,h);
  ['#17173f','#2c235b','#523a88','#da70a0','#ffe3af'].forEach((s,i)=>sky.addColorStop(i/4,s));
  rect(0,0,w,h,sky);
  for(let i=0;i<1200;i++)rect(random()*w,random()*h,.65+random()*2,1.4,'#fff2dc97');
  for(let j=0;j<52;j++){
    const x=random()*w,y=180+random()*630;
    for(let i=0;i<44;i++)rect(x+random()*190,y+random()*22,random()*140,random()*4,'#ffc4fa14');
  }
  // The sky wraps around a 25 m cylinder. Correct for its texel aspect
  // ratio and paint the moon above the tracks, behind the power lines.
  c.save();
  c.translate(w*.487,h*.487);
  c.scale(1,2*Math.PI*25*h/(31*w));
  const moonlight=c.createRadialGradient(0,0,24,0,0,218);
  moonlight.addColorStop(0,'#ffbb997d');
  moonlight.addColorStop(.32,'#f890b538');
  moonlight.addColorStop(1,'#ff94be00');
  rect(-218,-218,436,436,moonlight);
  c.save();
  c.rotate(-.68);
  c.beginPath();
  c.arc(0,0,41,Math.PI*.5,Math.PI*1.5);
  c.bezierCurveTo(-29,-25,-29,25,0,41);
  c.fillStyle='#fff5cd';
  c.shadowColor='#ffc293';
  c.shadowBlur=14;
  c.fill();
  c.restore();
  let stars=523;
  const scatter=()=> (stars=stars*16807%2147483647)/2147483647;
  for(let i=0;i<65;i++){
    const x=scatter()*1350-675,y=scatter()*540-440,r=1.3+scatter()*3.8;
    if(x*x+y*y<65*65)continue;
    rect(x-.45,y-r,.9,r*2,'#fff2ceab');
    rect(x-r*.72,y-.44,r*1.44,.88,'#ffe0cfca');
  }
  for(const [x,y,span] of [[-473,24,400],[-176,55,270],[9,-18,316],[92,15,332]]){
    for(let i=0;i<38;i++){
      const u=scatter(),len=span*(.03+.31*scatter());
      const top=y-9*Math.sin(u*Math.PI)+scatter()*14;
      rect(x+span*u,top,len,scatter()*4,'#e69ad419');
      if(i%4===0)rect(x+span*u,top+2,len,.85,'#ffbfaf47');
    }
  }
  c.restore();
  for(const [row,tint] of ['#75609a','#504379','#312951'].entries()){
    for(let x=0;x<w;){
      const length=42+Math.floor(116*random());
      const y=660+row*94+random()*173;
      rect(x,y,length,h,tint);
      rect(x+8,y-11,length*.65,13,tint);
      rect(x+26,y-33,2,27,tint);
      rect(x+25,y-34,4,3,'#ff8665');
      for(let a=x+6;a<x+length-10;a+=12)for(let j=y+8;j<h;j+=17){
        rect(a,j,8,10,random()>.66?'#ffcb96':'#ff9cc242');
        rect(a,j,8,1,'#ffe3c9ae');
      }
      x+=length;
    }
  }
  const glow=c.createLinearGradient(0,h-180,0,h);
  glow.addColorStop(0,'#ffb3ff00');glow.addColorStop(.86,'#ba84e3a4');glow.addColorStop(1,'#86519d');
  rect(0,h-180,w,180,glow);
}

// A parked city bike on the record shop side. Wheels and frame share a
// plane parallel to the pavement, with the basket turned towards the shop.
function bicycle(kit){
  const {fixed,rod,mesh,turn,box,cable,shadow}=kit;
  const x=-5.86, z=4.35, ink='#241e37',chrome='#bfafbb',pink='#e76687';
  for(const s of [-1,1]){
    const centre=z+s*.57;
    for(const [r,d,mat] of [[.321,.038,ink],[.295,.013,chrome],[.027,.012,chrome]]){
      mesh(fixed,new T.TorusGeometry(r,d,6,40),mat,x,.361,centre).rotation.y=turn;
    }
    for(let i=0;i<10;i++){
      rod(x,.361,centre,.004,.58,chrome).rotation.x=i*Math.PI/10;
    }
    shadow(x,0,centre,.51,1);
  }
  for(const [y1,z1,y2,z2,mat] of [
    [.36,-.57,1,-.37,chrome],[1,-.37,1.1,-.44,chrome],[.76,-.446,.33,.1,pink],
    [.56,-.51,.29,.09,pink],[.32,.09,.92,.265,pink],[.87,.25,.36,.57,pink],
    [.36,.57,.3,.03,pink],[.8,.255,.8,.75,chrome],[.8,.66,.36,.57,chrome]
  ]){
    const link=rod(x,(y1+y2)/2,z+(z1+z2)/2,.021,Math.hypot(y1-y2,z1-z2),mat);
    link.rotation.x=Math.atan2(z1-z2,y1-y2);
  }
  rod(x,.32,z+.1,.115,.07,ink).rotation.z=turn;
  box(x,.943,z+.26,.215,.087,.264,ink);
  rod(x,1.104,z-.445,.023,.55,chrome).rotation.z=turn;
  for(const s of [-1,1]){
    box(x+s*.205,1.104,z-.445,.14,.063,.057,ink);
    box(x+s*.15,.3,z+.07,.15,.036,.083,ink);
  }
  for(let i=0;i<4;i++){
    const y=.75+i*.075;
    cable([[x-.194,y,z-.78],[x,y,z-.86],[x+.194,y,z-.78],[x+.19,y,z-.58],[x-.19,y,z-.58],[x-.194,y,z-.78]],.009,chrome);
  }
  for(let i=-2;i<=2;i++)rod(x+i*.086,.864,z-.852+i*i*.013,.008,.26,chrome);
}

function district(kit){
  bicycle(kit);
  const {box,rod,cable,lit,panel,mesh,glow,up,turn,fixed,shadow}=kit;
  const ink='#1e1b38',metal='#56476a',warm=lit('#ffe390'),window=lit('#ffbd82');
  const skyMap=print(4096,1152,skyline);
  const sky=new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false});
  mesh(fixed,new T.CylinderGeometry(25,25,31,56,1,true),sky,0,14.6,2);
  const wall=new T.MeshLambertMaterial({map:print(768,512,(c,w,h)=>{
    c.fillStyle='#39294b';c.fillRect(0,0,w,h);
    for(let j=0;j<22;j++)for(let i=-1;i<10;i++){
      c.fillStyle=['#62506d','#5e506d','#584567','#5b496b'][(i*7+j*j+5)&3];
      c.fillRect(i*80+40*(j%2),j*24,78,22);
    }
  })});
  const shutters=createShutters(kit);
  const storefront=[glow('#fe8d73',.38),glow('#8ef5ff',.38)];
  const alleyGlow=glow('#ff9a8b',.31), streetGlow=glow('#ffd594',.67);
  const lightboxes=[lit('#c664a1'),lit('#ffc788')];
  // Three recessed side bays face each other across the crossing.
  for(const side of [-1,1]){
    const angle=-side*turn;
    for(let i=0;i<3;i++){
      const z=2+i*4.24;
      box(side*7.15,3.73,z,.64,7.46,4.25,wall);
      shutters(side,i);
      for(const y of [3.8,5.82]){
        for(let j=0;j<3;j++){
          const at=z-1.03+j*1.03;
          box(side*6.79,y,at,.12,1.21,.96,ink);
          if((i+j)%3===1)panel(side*6.718,y,at,.86,1.12,window,angle);
          for(let n=-2;n<=2;n++)box(side*6.694,y+n*.205,at,.06,.052,.88,metal);
        }
        box(side*6.676,y-.62,z,.46,.1,3.28,metal);
      }
      for(const q of [-1,1]){
        box(side*6.775,2.38,z+q*1.9,.18,4.76,.18,ink);
        rod(side*6.615,3.57,z+q*1.96,.059,7.14,metal);
      }
      box(side*6.624,2.84,z,.68,.11,3.8,i===1?'#337c97':'#c35571');
      box(side*6.45,2.75,z,.05,.032,2.92,warm);
      for(const j of [-1,1])panel(side*6.52,2.19,z+j*.9,3,2.55,storefront[i%2],angle);
    }
    // Low brick retaining walls by the bridge, and a row of receding lights.
    box(side*3.98,2.13,-5.57,4.25,4.26,3.19,wall);
    for(let i=0;i<6;i++){
      box(side*1.847,.87,-4.25-i*.48,.12,1.74,.06,metal);
      box(side*1.798,1.71,-4.25-i*.48,.13,.055,.42,warm);
    }
    for(let j=0;j<6;j++){
      const z=-10.85-j*1.12;
      const light=j%2?warm:window;
      box(side*2.46,1.6,z,1.87,3.2,1.12,j%2?ink:metal);
      panel(side*1.51,1.26,z,.89,1.43,light,angle);
      for(let k=-2;k<=2;k++)box(side*1.49,1.25,z+k*.21,.038,1.52,.033,ink);
      box(side*1.476,1.56,z,.041,.032,1,metal);
      box(side*1.42,2.42,z,.3,.36,1.08,j%2?'#eb4c7f':'#429ca7');
      box(side*1.435,2.34,z,.38,.024,1.05,light);
      box(side*1.37,2.03,z,.49,.078,1.06,ink).rotation.z=side*.19;
      panel(side*1.23,1.75,z,1.94,2.5,alleyGlow,angle);
      box(side*1.05,.017,z,.061,.013,1.06,'#e2beae');
    }
    for(let i=0;i<3;i++){
      const z=-4.69-i*.8;
      box(side*1.8,2.24,z,.079,.774,.54,metal);
      panel(side*1.738,2.24,z,.453,.67,lightboxes[i%2],angle);
      for(let j=-1;j<=1;j++)box(side*1.71,2.24+j*.14,z,.047,.057,.31,ink);
    }
  }
  // A slice of the original view continues beyond the walkable street.
  const distance=print(1536,768,paintAlley);
  distance.repeat.set(.39,.65);
  distance.offset.set(.333,.061);
  panel(0,2.01,-16.89,6.58,4.28,new T.MeshBasicMaterial({map:distance}));
  panel(0,1.32,-16.83,4.4,2.69,glow('#ffc4a5',.44));
  for(let i=-6;i<=6;i++){
    box(i*.262,.014,-6.46,.253,.019,.29,'#eda44f');
    for(let j=-1;j<=1;j++)box(i*.262+j*.066,.028,-6.46,.02,.012,.22,'#ffd78a');
  }
  // Electricity cables cross the open sky in several planes.
  for(const s of [-1,1]){
    const x=s*5.93,z=s===1?4.03:3.84;
    rod(x,3.57,z,.092,7.14,metal);
    rod(x,.79,z,.134,1.58,ink);
    for(let j=0;j<7;j++)rod(x,.31+j*.17,z,.136,.083,'#ffbb49');
    for(let j=0;j<3;j++){
      const y=6.78-j*.38;
      box(x,y,z,1.24,.07,.065,ink);
      for(const d of [-.45,-.21,.21,.45])rod(x+d,y+.07,z,.04,.14,metal);
      cable([[x,y,z],[4*s,y-.56,1.9],[1.67*s,y-.9,-1],[s*.89,y,-7.16]],.013,ink);
      cable([[x,y,z],[x+.07*s,y-1.01,8.73],[x,y,13]],.013,ink);
    }
    cable([[x,3.64,z],[x,4.2,z],[x-s*.74,4.43,z],[x-s*1.31,4.37,z]],.042,ink);
    box(x-s*1.25,4.34,z,.78,.12,.33,ink);
    box(x-s*1.25,4.27,z,.69,.056,.28,warm);
    panel(x-s*1.25,4.12,z+.2,2.78,2,streetGlow);
    panel(x-s*1.25,4.12,z-.2,2.78,2,streetGlow,Math.PI);
    shadow(x,0,z,.83,.85);
    for(let j=0;j<3;j++){
      const a=s*5.72, b=(s===1?9.28:8.87)+(j-1)*.63;
      box(a,.28,b,.71,.53,.632,metal);box(a,.53,b,.77,.082,.66,ink);
      for(let k=0;k<12;k++){
        const leaf=mesh(fixed,new T.IcosahedronGeometry(.243,0),['#19585c','#399473','#57ad9c'][k%3],
          a+Math.sin(k*7)*.213,.71+.14*Math.sin(k),b+Math.cos(k*4)*.21);
        leaf.scale.y=1.23;
      }
    }
  }
  for(let n=0;n<4;n++)cable([[-5.93,6.82-.3*n,3.84],[-1,5.88-.41*n,4.5],[5.93,6.82-.3*n,4.03]],.012,ink);
  for(let n=0;n<3;n++)cable([[-1.85,4.8+n*.35,-2.2],[-.27,4.27+n*.33,-2.63],[1.85,4.8+n*.38,-3.28]],.01,ink);
}

function drizzle(scene,road){
  const particles=[];
  for(let i=0;i<1650;i++){
    const x=Math.random()*14-7,z=Math.random()*21-7,y=Math.random()*8;
    // Cull whole drops, including their slant, under the shop roof.
    if((z<.65&&x< -1.85)||(z<1.04&&x>1.56))continue;
    particles.push(x,y,z,x,y+.16,z);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(particles,3));
  const uniforms={clock:{value:0},opacity:{value:0}};
  const lines=new T.LineSegments(geometry,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      void main(){
        vec3 p=position;
        float tip=float(gl_VertexID%2)*.16;
        p.y=mod(p.y-tip-clock*(7.+sin(p.z)),8.)+tip;
        p.x+=.15*p.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform float opacity;
      void main(){ gl_FragColor=vec4(.76,.83,1.,opacity); }
    `
  }));
  scene.add(lines);
  // Stop idle rain redraws when the whole storefront is out of sight.
  const front=new T.Box3(new T.Vector3(-6.8,0,0),new T.Vector3(-1.85,2.58,0));
  const frustum=new T.Frustum(), view=new T.Matrix4();
  let target=0,from=0,start=-Infinity;
  return {
    set(on){
      from=uniforms.opacity.value/.25;target=Number(on);start=performance.now();
    },
    advance(now,reduced){
      const t=reduced?1:T.MathUtils.smoothstep(now-start,0,510);
      if(t===1)start=-Infinity;
      const wet=T.MathUtils.lerp(from,target,t);
      lines.visible=wet>0;
      uniforms.opacity.value=.25*wet;
      if(Number.isFinite(now)&&!reduced)uniforms.clock.value=now/1000;
      road.update(wet,uniforms.clock.value);
      return t<1;
    },
    visible(camera){
      if(!lines.visible||!insideShop(camera.position))return lines.visible;
      view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      return frustum.setFromProjectionMatrix(view).intersectsBox(front);
    }
  };
}

export function buildRoom(scene){
  const kit=createKit();
  scene.background=new T.Color('#17173f');
  scene.fog=new T.FogExp2('#7963a3',.029);
  district(kit);
  const updateSleeve=buildRecordShop(kit,scene);
  const deck=buildTurntable(kit,scene);
  buildSobaShop(kit);
  const bowls=buildBowls(kit,scene), steam=buildSteam(scene);
  buildVenueFront(kit);
  const drink=buildDrink(kit,scene);
  const train=buildRailway(kit,scene);
  kit.bake();
  scene.add(kit.fixed);
  const road=buildRoad(scene);
  const rain=drizzle(scene,road);
  const moon=new T.HemisphereLight('#cbbeff','#e396bd',1.73);
  const warm=new T.DirectionalLight('#ffdebe',1.56);
  warm.position.set(-4,6,4);
  scene.add(moon,warm);
  for(const [x,y,z,color] of [[-4.58,2.22,-1.94,'#ffbc75'],[-3.6,2.52,1.43,'#ff638f'],[4.71,2.3,1.46,'#ff8837'],[2.64,1.63,1.38,'#78edff']]){
    const lamp=new T.PointLight(color,3.4,4.8,1.6);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  const duration=6200;
  let start=null, parked=0;
  let disc=0,playhead=null,spinning=false;
  const frustum=new T.Frustum(),view=new T.Matrix4();
  let moving=false;
  // Three renders the main camera first, then the wet pavement's camera.
  // Only invalidate a cached reflection if it contains an animated subject.
  scene.onBeforeRender=(_renderer,_scene,camera,target)=>{
    if(!target)moving=false;
    const plume=steam.activeBounds();
    if(!plume&&!spinning&&start===null)return;
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if((plume&&frustum.intersectsBox(plume))||
       (spinning&&frustum.intersectsBox(deck.bounds))||
       // The shop's only opening faces away from the tracks. Its solid
       // roof and rear wall also hide the train from the reflected camera.
       (start!==null&&!insideShop(camera.position)&&train.visible(frustum))){
      moving=true;
      if(target)road.invalidate();
    }
  };
  return {
    rain, update(){},
    record(index,clock){
      disc=index;
      playhead=clock;
      spinning=false;
      updateSleeve(index);
      deck.set(index,0);
      road.invalidate();
    },
    meal(index,seat,flavour,fresh){
      bowls.set(index,seat);
      drink.set(flavour,seat);
      steam.serve(seat,fresh);
      road.invalidate();
    },
    depart(reduced){
      const now=performance.now();
      // An offscreen train may have finished without another render.
      if(start!==null&&now-start<duration)return false;
      start=null;
      road.invalidate();
      if(reduced){
        parked=parked?0:.46;
        train.set(parked);
        return true;
      }
      parked=0;
      start=now;
      return true;
    },
    animate(now){
      steam.advance(now);
      if(playhead){
        // In reduced motion just show the needle down, then at rest.
        if(spinning!==Number.isFinite(now))road.invalidate();
        spinning=Number.isFinite(now);
        deck.set(disc,spinning?playhead():.5);
      }
      if(start===null)return false;
      const t=T.MathUtils.smoothstep(now-start,0,duration);
      train.set(t);
      if(t===1)start=null;
      return false;
    },
    moving:()=>moving,
  };
}
