import * as T from 'three';
import { print } from './prints.js';

// The riser feet and the two banks of pin spots share four circuits.
// All lenses on one circuit share their material even after batching.
export function rigStage(kit, lamps) {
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
  const lights=lamps.map(([lamp,halo,pool,shaft,reflection],i)=>{
    const led=lit('#fff');
    const spill=glow(lamp.color,.5);
    lamps[i].push(spill);
    const x=(i-1.5)*1.18;
    for(let j=-4;j<=4;j++)box(x+j*.127,.072,-1.064,.088,.035,.022,led);
    panel(x,.018,-.88,1.43,1.29,spill,0,up);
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
  return function react(audio) {
    const dt=audio?Math.min(.15,Math.abs(audio.time-last)):0;
    last=audio?.time??0;
    lights.forEach(({lamp,halo,pool,shaft,reflection,spill,led},i)=>{
      const target=audio?.[channels[i]]??0;
      const k=1-Math.exp(-dt*(target>envelope[i]?23:9));
      const level=audio?envelope[i]+(target-envelope[i])*k:0;
      envelope[i]=level;
      led.color.copy(lamp.color).multiplyScalar(.45+level*1.8);
      spill.opacity=.19+level*.5;
      shaft.opacity=.125+level*.135;
      reflection.opacity=.21+level*.26;
      pool.opacity=.47+level*.19;
      halo.opacity=.62+level*.31;
    });
  };
}
