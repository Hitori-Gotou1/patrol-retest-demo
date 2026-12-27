import * as T from 'three';
import { end, peak } from './bay.js';

// Draw the flight of each ember in the same coordinates as the painted coast.
// A strip follows its ballistic path. The shutter controls how far back along
// that path light accumulates. The pinprick at the tip is a separate billboard.
const vertexShader = `
attribute vec4 origin;
attribute vec4 speed;
attribute vec4 light;
attribute vec4 timer;
uniform float clock, exposure;
varying vec2 mark, grid;
varying vec3 ink;
varying float alpha, seed;
vec3 trajectory(float t){
  float d=(1.-exp(-2.65*t))*1.045;
  vec3 p=speed.xyz*d;
  p.y+=speed.w*t*t;
  p.x+=5.5*t*t;
  float depth=730./(730.-p.z);
  return vec3(p.xy*depth,depth);
}
void main(){
  float age=clock-origin.z;
  float life=timer.x;
  float elapsed=clamp(age,0.,life);
  if(timer.w<0.)elapsed=mix(elapsed,min(elapsed,.73),exposure);
  float trail=mix(timer.y,life,exposure*step(0.,timer.w));
  float t=mix(max(0.,elapsed-trail),elapsed,uv.x);
  seed=timer.z;
  float rocket=timer.w;
  float bright=smoothstep(0.,.065,age)*(1.-smoothstep(.48*life,life,age));
  float fade=mix(bright,smoothstep(0.,.08,age),exposure);
  float flicker=.81+.19*sin(seed+clock*23.);
  #ifdef HEAD
    t=elapsed;
    mark=uv*2.-1.;
    vec3 p=trajectory(t);
    vec2 shift=mark*light.a*7.4;
    alpha=mix(bright,fade*.58,exposure)*flicker*.93;
  #else
    mark=vec2(uv.x,uv.y*2.-1.);
    vec3 p=trajectory(t);
    vec2 dir=trajectory(t+.01).xy-p.xy;
    vec2 side=vec2(dir.y,-dir.x)/max(length(dir),.0001);
    vec2 shift=side*mark.y*light.a*2.75;
    float integrated=(.14+.86*smoothstep(0.,.49,uv.x))*(.88+.12*uv.x);
    alpha=fade*mix(pow(uv.x,1.12),integrated,exposure*step(0.,timer.w));
    if(rocket< -1.5)alpha*=1.35;
    alpha*=mix(1.,.33+ .67*flicker,smoothstep(.15,.72,age));
  #endif
  if(rocket>.5){
    // Rockets climb quickly and decelerate up to the break point.
    float q=clamp(t/life,0.,1.);
    p=vec3(speed.xy*(1.7*q-.7*q*q),1.);
    p.x+=sin(q*15.+seed)*1.6*(1.-q);
    alpha*=mix(1.,.59,exposure);
  }
  grid=origin.xy+p.xy+shift*p.z;
  ink=light.rgb*origin.w;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(grid,0.,1.);
}`;
const fragmentShader = `
varying vec2 mark, grid;
varying vec3 ink;
varying float alpha, seed;
void main(){
  if(grid.x<0.||grid.x>1536.||grid.y<0.||grid.y>470.)discard;
  float mask=smoothstep(0.,22.,grid.y)*(1.-smoothstep(387.,469.,grid.y));
  #ifdef HEAD
    float d=dot(mark,mark);
    float f=.38*exp(-6.4*d)+1.13*exp(-56.*d);
    vec3 hue=mix(ink,vec3(1.,.91,.73),.67*exp(-45.*d));
  #else
    float d=mark.y*mark.y;
    float f=.165*exp(-4.*d)+.925*exp(-37.*d);
    float grit=sin(dot(grid,vec2(.75,.48))+seed);
    f*=.88+.12*grit;
    vec3 hue=ink;
  #endif
  gl_FragColor=vec4(hue,mask*alpha*f);
}`;

// All shells, including the two flanking shells and the fan of comets from
// the breakwater, share two instanced draws. No per-frame geometry uploads.
function volley(style,centre){
  // timer.w selects one of four paths: 1 rising rocket, 0 ballistic
  // streak, -1 short-lived spark, -2 halo surrounding the heart.
  const origin=[],speed=[],light=[],timer=[],lights=[];
  let n=13047+style;
  const rand=()=> (n=n*16807%2147483647)/2147483647;
  const tau=2*Math.PI;
  const tint=new T.Color();
  const honey='#ff8809',cream='#ffdd72',rose='#ff1152',pink='#ff4a99',mint='#15efd0',
    blue='#2067ff',purple='#9440ff';
  function spark(x,y,delay,power,vx,vy,vz,g,color,size,life,tail,rocket=0){
    origin.push(x,y,delay,power);
    speed.push(vx,vy,vz,g);
    tint.set(color).convertLinearToSRGB();
    light.push(tint.r,tint.g,tint.b,size);
    timer.push(life,tail,rand()*123,+rocket);
  }
  function shell(x,y,time,r,palette,type='round'){
    const lift=.79+rand()*.22;
    spark(920,459,time-lift,1,x-920,y-459,0,0,cream,1.74,lift,.41,true);
    lights.push({x,y,time,r,color:palette[0]});
    const willow=type==='willow',small=r<110;
    const count=small?68:willow?202:223;
    for(let i=0;i<count;i++){
      // Fibonacci sphere. Vary depth as well as angle to break up the rim.
      const z=(i+.5)/count*2-1,a=i*2.39996323;
      const radius=r*(type==='heart'?1:Math.sqrt(1-z*z))*(.9+.118*rand());
      const vx=radius*Math.sin(a),vy=radius*Math.cos(a),vz=z*r*.47;
      const g=willow?46+rand()*31:10+rand()*16;
      const delay=time+rand()*.058;
      const life=willow?1.63+.89*rand():1.25+.77*rand();
      const color=palette[i%palette.length];
      spark(x,y,delay,.98,vx,vy,vz,g,color,small ? 1 : 1.56,life,willow ? .92 : .41,type==='heart'?-2:0);
      // Scattered little secondaries linger at the tips of the main spokes.
      if(!small)for(let j=0;j<(willow?2:1);j++){
        const k=.84+rand()*.24;
        spark(x,y,delay+.065*rand(),.78,vx*k+rand()*8-4,vy*k+rand()*8-4,vz,g+rand()*7,
          j?color:cream,.51+.54*rand(),life+.25*rand(),.11,-1);
      }
    }
    if(type==='heart'){
      for(let i=0;i<192;i++){
        const u=tau*i/192;
        const vx=16*Math.sin(u)**3,vy=-13*Math.cos(u)+5*Math.cos(2*u)+2*Math.cos(3*u)+Math.cos(4*u);
        spark(x,y-10,time+.17,.92,vx*6.51,vy*6.3,0,7,i%3?pink:cream,1.46,1.65,.11,-1);
      }
    }else{
      const num=small?38:158;
      for(let i=0;i<num;i++){
        const a=tau*i/num;
        const d=r*(type==='petal' ? .41+.111*Math.cos(a*5)+rand()*.025 : .38+rand()*.067);
        spark(x,y,time+.12,.85,d*Math.sin(a),d*Math.cos(a),0,12,
          i%2?cream:willow?purple:mint,1.21,1.42,.182,-1);
      }
    }
  }
  const x=centre;
  if(style===1){
    shell(x,209,1.12,195,[rose,rose,pink,cream],'petal');
    shell(x-257,276,1.39,78,[mint,blue]);
    shell(x+252,298,1.46,84,[honey,pink]);
  }else if(style===2){
    shell(x,148,1.05,143,[honey,cream,'#ff551b'],'willow');
    shell(x-234,302,1.31,94,[purple,pink]);
    shell(x+232,265,1.46,91,[blue,mint]);
  }else{
    shell(x,211,1.13,187,[pink,rose,rose,purple],'heart');
    shell(x-256,273,1.28,86,[honey,cream]);
    shell(x+248,306,1.42,75,[blue,mint]);
    shell(x-178,351,1.33,52,[rose,pink]);
  }
  // The last two salvos open on either side of the launch pier. A long
  // exposure includes their entire flight as well as the leading shell.
  for(const side of [-1,1])for(let i=-7;i<=7;i++){
    const a=i*.14,d=(i%2?66:107)+rand()*26;
    spark(913+side*175,458,2.02+Math.abs(i)*.013,.95,Math.sin(a)*d,-Math.cos(a)*d,0,82,
      i%2?cream:side>0?rose:mint,1.57,1.32,.29);
  }
  for(let i=-10;i<=10;i++){
    const a=i*.115,d=(i%2?85:119)+rand()*21;
    spark(921,455,1.44+Math.abs(i)*.022,.93,Math.sin(a)*d,-Math.cos(a)*d,0,64,
      i%2?honey:cream,1.37,1.22,.52);
  }
  return {origin,speed,light,timer,lights};
}

function layer(uniforms,head){
  const geo=new T.InstancedBufferGeometry();
  const strip=new T.PlaneGeometry(1,1,head?1:16,1);
  geo.index=strip.index;
  geo.setAttribute('position',strip.attributes.position);
  geo.setAttribute('uv',strip.attributes.uv);

  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    defines:head?{HEAD:1}:{},transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  return mesh;
}

// Handfuls of broken horizontal glints confined to the open patch of water,
// between the underpass and the island. Their colour follows the aerial burst.
function wake(){
  const geo=new T.BufferGeometry();
  const points=[],uv=[],indices=[];
  for(let i=0;i<270;i++){
    const t=i/270,u=Math.sin(i*197.4),v=Math.sin(i*42.56);
    const x=935+(u+v)*(.25+t)*39,y=445+Math.pow(t,1.42)*147;
    const w=(1+Math.sin(27.8*i)*.53)*(3+11*t);
    for(const sign of [-1,1])points.push(x-w,y+sign*(.5+t),0,x+w,y+sign*(.5+t),0);
    uv.push(-1,i,1,i,-1,i,1,i);
    const j=i*4;
    indices.push(j,j+1,j+2,j+1,j+2,j+3);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const uniforms={tint:{value:new T.Color()},time:{value:0}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 line;
      void main(){line=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 line;
      uniform vec3 tint; uniform float time;
      void main(){
        float a=.47+.36*sin(time*6.+line.y*17.);
        gl_FragColor=vec4(tint,a*(1.-line.x*line.x));
      }`});
  material.forceSinglePass=true;
  return new T.Mesh(geo,material);
}

export function fireworks(kit,scene){
  const field=new T.Group();
  field.position.set(-1.445,2.665,-2.718);
  field.scale.set(2.89/1536,-1.75/960,1);
  field.visible=false;
  scene.add(field);
  const water=wake();
  field.add(water);
  const uniforms={clock:{value:0},exposure:{value:0}};
  const spill=new T.PointLight(0,0,4.1,1.4);
  spill.position.set(.26,1.86,-2.068);
  scene.add(spill);
  const fog=Array.from({length:4},()=>{
    const disc=kit.panel(0,0,0,1,1,kit.glow('#ffffff',0),0,0,field);
    disc.material.side=T.DoubleSide;
    disc.material.forceSinglePass=true;
    disc.renderOrder=1;
    return disc;
  });
  // Allocate once on the first launch. Keep the shaders and the two instance
  // buffers alive across encores and rapid changes of firework or aim.
  let current=null,show,started=-Infinity,still=null;
  const strokes=[];
  function set(next){
    if(current===next)return;
    const rebuild=next?.style&&(next.style!==current?.style||next.x!==current?.x);
    current=next;
    still=null;
    started=next?.style?performance.now():-Infinity;
    if(!next?.style){field.visible=false;spill.intensity=0;return;}
    if(!rebuild)return;
    if(!strokes.length){
      strokes.push(layer(uniforms,false),layer(uniforms,true));
      field.add(...strokes);
    }
    show=volley(next.style,next.x);
    for(const {geometry} of strokes){
      for(const key of ['origin','speed','light','timer']){
        let attr=geometry.getAttribute(key);
        if(!attr){
          attr=new T.InstancedBufferAttribute(new Float32Array(4*1280),4);
          attr.setUsage(T.DynamicDrawUsage);
          geometry.setAttribute(key,attr);
        }
        attr.array.set(show[key]);
        attr.needsUpdate=true;
      }
      geometry.instanceCount=show.origin.length/4;
    }
    fog.forEach((mesh,i)=>{
      const lamp=show.lights[i];
      mesh.visible=!!lamp;
      if(!lamp)return;
      mesh.position.set(lamp.x,lamp.y,0);
      mesh.scale.setScalar(lamp.r*3.2);
      mesh.material.color.set(lamp.color);
    });
    spill.color.set(show.lights[0].color);
  }
  function frame(value){
    still=value;
    started=-Infinity;
  }
  function animate(now,reduced){
    if(!current?.style)return false;
    const snapshot=current.style===2?2.21:peak;
    const t=still===true?2.62:still===false||reduced?snapshot:(now-started)/1000;
    field.visible=t>=0&&t<end;
    if(!field.visible){spill.intensity=0;started=-Infinity;return t<0;}
    uniforms.clock.value=t;
    uniforms.exposure.value=still===true?1:0;
    let glow=0;
    for(const [i,lamp] of show.lights.entries()){
      const dt=(still===true?snapshot:t)-lamp.time;
      const power=T.MathUtils.smoothstep(dt,0,.19)*(1-T.MathUtils.smoothstep(dt,.48,2.04));
      fog[i].material.opacity=power*.47;
      glow+=power*(i ? .15 : .78);
    }
    spill.intensity=glow*1.25;
    water.material.uniforms.time.value=t;
    water.material.uniforms.tint.value.copy(spill.color).convertLinearToSRGB().multiplyScalar(glow);
    if(reduced||still!==null){started=-Infinity;return false;}
    return true;
  }
  return {set,animate,frame};
}
