import * as T from 'three';
import { print } from './prints.js';

// Use the view angle on the cone to soften its silhouette. The depth
// buffer still cuts the beam at the instruments when viewed from the side.
function spotlight(kit,x,tint) {
  const top=new T.Vector3(x,3.23,-1.58);
  const foot=new T.Vector3(.58*x,.12,-2.64);
  const axis=top.clone().sub(foot);
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:tint}, strength:{value:.18}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    side:T.DoubleSide, forceSinglePass:true,
    vertexShader:`
      varying vec3 eye, surface;
      varying float height;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        surface=normalMatrix*normal;
        height=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float strength;
      varying vec3 eye, surface;
      varying float height;
      void main(){
        float facing=abs(dot(normalize(eye),normalize(surface)));
        float falloff=smoothstep(.0,.35,height)*(.18+.82*height*height);
        float mist=falloff*smoothstep(.04,.93,facing)*smoothstep(.0,.65,length(eye));
        gl_FragColor=vec4(tint,mist*strength);
        #include <colorspace_fragment>
      }`
  });
  const cone=kit.mesh(kit.fixed,new T.CylinderGeometry(.126,1.14,axis.length(),32,1,true),material,0,0,0);
  cone.position.lerpVectors(foot,top,.5);
  cone.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  return material.uniforms.strength;
}

// Broken highlights from the footlights on the varnished floorboards.
function reflectedLight(c,w,h){
  let seed=193;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const strip=c.createLinearGradient(0,0,w,0);
  for(const [at,a] of [[0,0],[.25,.16],[.47,.77],[.5,1],[.53,.77],[.75,.16],[1,0]])
    strip.addColorStop(at,'rgba(255,255,255,'+a+')');
  c.fillStyle=strip;
  for(let y=0;y<h;y++){
    c.globalAlpha=(.32+.68*random())*(1-y/h)**2;
    c.fillRect(0,y,w,1);
  }
}

// The riser feet and the two banks of pin spots share four circuits.
// All lenses on one circuit share their material even after batching.
export function rigStage(kit, colors) {
  const {fixed, box, panel, mesh, rod, lit, cable, glow, up, shadow}=kit;
  const steel='#554356', black='#181626', edge='#866371';
  const warm=lit('#ffdc95'), glass=lit('#fff1de');
  const bulbs=glow('#ff9d55',.62);
  for (const y of [2.025,3.375]){
    box(0,y,-4.115,4.58,.078,.06,black);
    for (let i=-12;i<=12;i++){
      const x=i*.18;
      rod(x,y,-4.07,.021,.028,warm).rotation.x=Math.PI/2;
      panel(x,y,-4.046,.2,.2,bulbs);
    }
  }
  const streaks=print(128,384,reflectedLight);
  let seed=73;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const lights=colors.map((color,i)=>{
    const source=[-2.95,-.99,.99,2.95][i];
    const lamp=lit(color), halo=glow(color,.62), pool=glow(color,.47);
    const shaft=spotlight(kit,source,lamp.color);
    rod(source,3.6,-1.58,.077,.24,black);
    rod(source,3.445,-1.58,.198,.3,black);
    rod(source,3.31,-1.58,.204,.035,steel);
    rod(source,3.268,-1.58,.165,.057,lamp);
    rod(source,3.235,-1.58,.121,.02,glass);
    panel(source,3.25,-1.365,1.29,1.2,halo);
    // A few specks caught in each beam. They share the lens material and
    // move only in parallax, with no animation loop or extra draw calls.
    for(let j=0;j<28;j++){
      const t=.06+random()*.78, radius=(.13+t)*Math.sqrt(random());
      const angle=random()*Math.PI*2, size=.012+random()*.037;
      panel(source*(1-.42*t)+radius*Math.cos(angle),3.23-3.11*t,
        -1.58-1.06*t+radius*Math.sin(angle),size,size,halo);
    }
    panel(source,1.62,-4.084,3.9,4.91,pool);
    panel(source*.58,.187,-2.64,2.72,2.52,pool,0,up);
    if(i===0||i===3) {
      const side=Math.sign(source);
      panel(side*1.86,.18,-2.15,2.23,1.79,halo,0,up);
      panel(side*4.35,.18,-2.26,1.58,1.44,pool,0,up);
    }
    const reflection=new T.MeshBasicMaterial({
      color,map:streaks,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    });
    const led=lit('#fff');
    const spill=glow(lamp.color,.5);
    const x=(i-1.5)*1.18;
    for(let j=-4;j<=4;j++)box(x+j*.127,.072,-1.064,.088,.035,.022,led);
    panel(x,.018,-.88,1.43,1.29,spill,0,up);
    panel(x,.014,1.08,1.88,4.28,reflection,0,up);
    return {lamp,halo,pool,shaft,reflection,led,spill};
  });
  const grill=new T.MeshLambertMaterial({map:print(384,144,(c,w,h)=>{
    c.fillStyle='#252334'; c.fillRect(0,0,w,h);
    c.fillStyle='#0c0917';
    for(let y=6;y<h;y+=9)for(let x=5;x<w;x+=9)c.fillRect(x,y,5,5);
    c.fillStyle='#ffe6b9';c.font='italic 900 25px sans-serif';c.fillText('STARRY ★',122,85);
    c.fillStyle='#ff7a9b';c.fillRect(132,93,100,3);
  })});
  for (const side of [-1,1]){
    const x=side*2.85;
    // Side trusses and banks of audience-facing par cans.
    for(const dx of [-.21,.21])rod(x+dx,2.49,-3.97,.037,3.04,steel);
    for(let j=0;j<9;j++)box(x,1.49+j*.284,-3.96,.5,.03,.03,edge).rotation.z=j%2?.6:-.6;
    for(let j=0;j<3;j++){
      const y=2.18+j*.467;
      const bank=lights[side<0?j%2:3-j%2];
      rod(x,y,-3.81,.185,.29,black).rotation.x=Math.PI/2;
      rod(x,y,-3.645,.17,.05,steel).rotation.x=Math.PI/2;
      rod(x,y,-3.61,.142,.03,bank.lamp).rotation.x=Math.PI/2;
      for(let k=0;k<7;k++){
        const a=k*Math.PI/3,r=k===6?0:.086;
        rod(x+Math.cos(a)*r,y+Math.sin(a)*r,-3.59,.032,.01,glass).rotation.x=Math.PI/2;
      }
      panel(x,y,-3.56,1.2,1.2,bank.halo);
    }
    // Foldback monitors and the return leads sit just inside the stage lip.
    const mx=side*2.64;
    const monitor=new T.Group();
    fixed.add(monitor);
    monitor.position.set(mx,.16,-1.57);
    monitor.rotation.y=-side*.17;
    box(0,.147,0,.84,.28,.53,black,0,monitor);
    box(0,.282,0,.84,.16,.52,black,0,monitor).rotation.x=.3;
    panel(0,.15,.268,.77,.246,grill,0,0,monitor);
    for(const dx of [-.41,.41]){
      box(dx,.153,.265,.037,.289,.038,steel,0,monitor);
      box(dx,.04,0,.053,.08,.56,steel,0,monitor);
    }
    shadow(mx,.164,-1.57,1.63,1.15);
    cable([[mx,.29,-1.7],[side*3.16,.19,-1.73],[side*3.33,.18,-1.85],
      [side*3.15,.182,-2.08],[side*3.35,.18,-2.28],[side*4.16,.19,-2.61]]);
  }

  // Light intensity follows the played samples, including each fader.
  // Low-pass the envelope to avoid strobing on fast percussion.
  const channels=['guitar','drums','mic','bass'];
  const envelope=[0,0,0,0];
  let last=0;
  function react(audio) {
    const dt=audio?Math.min(.15,Math.abs(audio.time-last)):0;
    last=audio?.time??0;
    lights.forEach(({lamp,halo,pool,shaft,reflection,spill,led},i)=>{
      const target=audio?.[channels[i]]??0;
      const k=1-Math.exp(-dt*(target>envelope[i]?23:9));
      const level=audio?envelope[i]+(target-envelope[i])*k:0;
      envelope[i]=level;
      led.color.copy(lamp.color).multiplyScalar(.45+level*1.8);
      spill.opacity=.19+level*.5;
      shaft.value=.196+level*.154;
      reflection.opacity=.36+level*.34;
      pool.opacity=.47+level*.19;
      halo.opacity=.62+level*.31;
    });
  }
  return {lights,react};
}
