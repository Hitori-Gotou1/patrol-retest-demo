import * as T from 'three';
import { seeded } from './coastSky.js';

const {sin,cos,PI}=Math,tau=2*PI;

// One translucent bell, its dotted fringe, oral arms and threads form a
// single surface batch. The displacement is evaluated in local coordinates.
function medusa(){
  const p=[],tint=[],index=[],rand=seeded(76);
  function strip(rows,cols,make){
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const [x,y,z,c,a]=make(i/rows,j/cols);
      const v=p.length/3;
      p.push(x,y,z);tint.push(c,a);
      if(i&&j)index.push(v,v-1,v-cols-1,v-1,v-cols-1,v-cols-2);
    }
  }
  for(let k=0;k<18;k++){
    const a=k/18*tau,h=1+rand()*1.41;
    strip(21,3,(t,s)=>{
      const r=.74-.21*t+.077*sin(t*11+3*a),w=.012*(1.25-t);
      return [cos(a)*r+w*cos(s*tau),-h*t,sin(a)*r+w*sin(s*tau),.7,.77-t*.51];
    });
  }
  for(let k=0;k<5;k++){
    const a=k/5*tau;
    strip(40,4,(t,s)=>{
      const r=.201+.097*sin(t*7+a)+.064*sin(51*t),w=(1-t*.88)*(.096+.049*sin(51*t));
      return [cos(a)*r+w*cos(s*tau),-t*1.7+.23,sin(a)*r+w*sin(s*tau),.35+.4*s,.425];
    });
  }
  // Four coloured loops inside the bell, just below the crown.
  for(let k=0;k<4;k++){
    const b=k*PI/2;
    strip(24,4,(t,s)=>{
      const a=t*tau,r=.193+.022*cos(s*tau);
      const x=.289*cos(b)+r*cos(a),z=.289*sin(b)+r*sin(a);
      return [x,.636-.51*(x*x+z*z)+.03*sin(s*tau),z,.94,.91];
    });
  }
  strip(18,80,(t,s)=>{
    const a=s*tau,b=t*1.77,r=.8*sin(b)*(1+.026*t*t*cos(a*16));
    const fluting=(.5+.5*cos(16*a))**7;
    return [r*cos(a),.727*cos(b)+.104+.076*t**4*cos(16*a),r*sin(a),
      .071+.52*fluting+.67*t**14+.39*(1-t)**4,.31+t**3*.43+.15*fluting];
  });
  strip(2,96,(t,s)=>{
    const a=s*tau,r=.801*(1+.026*cos(a*16));
    return [r*cos(a),-.04+.076*cos(16*a)+.044*t,r*sin(a),1,.95];
  });
  for(let k=0;k<48;k++){
    const a=tau*k/48,r=.806*(1+.026*cos(a*16)),h=.037+.07*cos(16*a);
    strip(3,3,(t,s)=>[r*cos(a)+.018*sin(t*PI)*cos(s*tau),h+.019*cos(t*PI),r*sin(a)+.018*sin(t*PI)*sin(s*tau),1,1]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('ink',new T.Float32BufferAttribute(tint,2));
  geo.setIndex(index);
  return geo;
}

export function jellyfish(scene,formation){
  const clock={value:0},night={value:0},geo=medusa(),group=new T.Group();
  scene.add(group);
  // Far to near. Individual bells can sort correctly when walking past.
  const swarm=formation??[
    [11,3.04,-1.93,.59],[9.34,4.94,3.33,.81],[8,.56,1.68,.64],
    [8.6,2.65,-4.4,.49],[7.24,.92,-2.69,.59],[6.91,4.21,-2.32,.46],
    [6.71,3.25,1.24,.53],[5.91,2.32,-.81,1.04]
  ];
  const hues=[0x82fcff,0xff8bcf,0xffb562,0xff7edd,0x6eeaff,0xffb465,0xff86b6,0xff736e];
  const lights=[0x988bff,0x62daff,0xff639c,0x5ff8ff,0xb781ff,0xff7bc6,0x5edbff,0xff65da];
  const bells=swarm.map(([x,y,z,size],i)=>{
    const mat=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      uniforms:{clock,night,offset:{value:i*2.19},
        shell:{value:new T.Color(hues[i])},fluor:{value:new T.Color(lights[i])}},
      vertexShader:`
        attribute vec2 ink;
        varying vec2 paint;
        uniform float clock,offset;
        void main(){
          float t=clock*4.+offset;
          float fall=max(-position.y,0.);
          vec3 p=position;
          p.xz*=1.+.071*sin(t+position.y*1.6);
          p.y*=1.-.121*sin(t);
          p.z+=fall*.148*cos(clock*2.+offset+position.y*2.);
          p.x+=fall*.111*sin(clock*3.+offset+position.y*1.7);
          paint=ink;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 paint;
        uniform vec3 shell,fluor;
        uniform float night;
        void main(){
          vec3 col=mix(shell,fluor*(1.35+paint.x),night);
          col=mix(col,vec3(1.,.98,.84),paint.x*.96);
          gl_FragColor=vec4(col,paint.y);
          #include <colorspace_fragment>
        }`
    });
    const bell=new T.Mesh(geo,mat);
    bell.scale.setScalar(size);
    group.add(bell);return bell;
  });
  return {bells,jelly:bells.at(-1),swim(t,dark){
    clock.value=t;night.value=dark;
    bells.forEach((bell,i)=>{
      const [x,y,z]=swarm[i],a=t+i*2.19;
      bell.position.set(x+.12*cos(a),y+.31*sin(a)+.086*sin(4*t+i*2.19),z+.24*sin(a));
      bell.rotation.set(.27*sin(a),a,.15+.31*cos(a));
    });
  }};
}
