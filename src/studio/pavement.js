import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { print } from './prints.js';

// Ground plate in centimetres. Lamplight is baked into the dry asphalt,
// while the damp patches pick up the actual storefronts and moving train.
function pavement(c,w,h){
  let seed=377;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  c.scale(w/24,h/32);c.translate(12,14);
  const fill=(color,x,z,w,h)=>{c.fillStyle=color;c.fillRect(x,z,w,h);};
  fill('#373250',-12,-14,24,32);
  for(let i=0;i<450;i++){
    const x=rand()*22-11,z=rand()*31-14;
    fill(i%2?'#d39abe06':'#160e330a',x,z,rand()*2.9,.03+rand()*.33);
  }
  for(let side of [-1,1]){
    for(let i=0;i<76;i++){
      const z=i*.54-12;
      for(let k=0;k<12;k++){
        const x=1.16+k*.574;
        const tone=['#564668','#594765','#5c4964','#64516a',' #564b6a'][Math.floor(rand()*5)];
        fill(tone,side*x,z,.562*side,.526);
        fill('#ffdac12b',side*x,z,.56*side,.015);
      }
      fill('#9a8399',side*1.06,z,.09*side,.526);
    }
  }
  // A T-junction opens out onto the stage entrance.
  fill('#403b59',-9,2.27,18,7.64);
  for(let k=0;k<26;k++){
    fill('#c0b0ac',k*.67-8.6,2.19,.654,.069);
    fill('#c0b0ac',k*.67-8.6,9.91,.654,.069);
  }
  fill('#514565',-1.08,2.02,2.16,.29);
  for(const x of [-.98,.98])fill('#b6a4b2',x,-12,.047,14);
  for (const z of [2.48,9.52]) {
    for(let x=-7;x<7;x+=.67)if(Math.abs(x)>1.26)fill('#c5b8cf',x,z,.636,.042);
  }
  for(let i=0;i<10;i++)fill('#d3bfd0',-1.42,3.04+i*.628,2.84,.32);
  for(const x of [-1.9,1.8])fill('#baafbf',x,2.78,.074,6.46);
  for(let i=0;i<10;i++)if(i!==4&&i!==5)fill('#e2bb72',i*1.64-8.15,5.99,.78,.055);
  for(const [x,z] of [[-2.74,4.08],[3.53,8.14],[0,-3.5]]){
    c.save();c.translate(x,z);
    for(let i=0;i<5;i++){
      c.beginPath();c.arc(0,0,.39-i*.022,0,2*Math.PI);
      c.fillStyle=i%2?'#88738a':'#241d35';c.fill();
    }
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)if(i*i+j*j<18){
      fill('#77627b',i*.067,j*.067,.046,.015);
      fill('#51455b',i*.067+.02,j*.067-.02,.015,.046);
    }
    c.restore();
  }
  for(let i=0;i<180;i++){
    let x=rand()*14-7,z=rand()*21-8;
    c.strokeStyle='#130e3266';c.lineWidth=.009;
    c.beginPath();c.moveTo(x,z);
    for(let j=0;j<6;j++)c.lineTo(x+=rand()*.23-.07,z+=rand()*.16-.05);
    c.stroke();
  }
  for (const [x,z,r,hue] of [[-3.6,1.4,3.5,'#f26b998e'],[4.8,1.28,2.36,'#ff81169c'],
    [2.4,1.35,1.75,'#56ecff9b'],[-1.22,-2.9,2.2,'#c45faa56'],[1,-1,1.85,'#655aeb70'],
    [0,11.84,3.8,'#fa547188'],[-5.49,4.3,2,'#febe7288'],[5.57,4.29,2.78,'#5087ff8f']]){
    const pool=c.createRadialGradient(x,z,0,x,z,r);
    pool.addColorStop(0,hue);pool.addColorStop(1,hue.slice(0,7)+'00');
    c.globalCompositeOperation='lighter';fill(pool,x-r,z-r,r*2,r*2);
  }
  c.globalCompositeOperation='source-over';
  for(let i=0;i<63000;i++){
    fill(i%4?'#210f2930':'#fffadf30',rand()*15-7.5,rand()*19-6,.012+rand()*.065,.011+rand()*.022);
  }
}

const shader={
  uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},
    ground:{value:null},spill:{value:null},wet:{value:0},clock:{value:0}},
  vertexShader:`
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec2 tiled;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      tiled=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse, ground;
    uniform float wet, clock;
    uniform vec4 spill;
    varying vec4 projected;
    varying vec2 tiled;
    float rand(vec2 p){
      vec3 q=fract(p.xyx*.1031);
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
    }
    void main(){
      vec2 p=tiled*vec2(24.,32.);
      float grit=rand(floor(p*123.));
      vec3 base=texture2D(ground,tiled).rgb*(.90+.18*grit);
      if(wet==0.){
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 uv=projected.xy/projected.w;
      float fleck=noise(p*vec2(9.,62.));
      float lake=smoothstep(.31,.68,noise(p*vec2(1.35,2.1))+.31*fleck-.12);
      vec2 ripple=fract(p*2.)-.5;
      float tick=fract(clock*1.4+rand(floor(p*2.))*17.);
      float ring=(1.-smoothstep(.009,.033,abs(length(ripple)-tick*.45)))*(1.-tick);
      float rippleLight=ring*step(.84,rand(floor(p*2.)+.55))*wet;
      uv+=vec2((fleck-.5)*.019,(grit-.5)*.055+(fleck-.5)*.09)*mix(1.,.39,lake);
      uv.y+=rippleLight*.026;
      vec3 reflection=texture2D(tDiffuse,uv).rgb*.50;
      reflection+=texture2D(tDiffuse,uv+vec2(0,.012)).rgb*.25;
      reflection+=texture2D(tDiffuse,uv-vec2(0,.012)).rgb*.25;
      vec3 damp=base*.57+vec3(.013,.012,.031)+reflection*(.21+.57*lake)+rippleLight*.09;
      // Cab light scattered by the same broken patches as the reflection.
      // The tactile strip and alley walls bound the streak in world space.
      if(wet>0. && spill.y>0.){
        vec2 local=p-vec2(12.,23.);
        float aperture=1.-smoothstep(1.37,1.84,abs(local.x));
        float lengthwise=1.-smoothstep(.35,2.1,abs(local.y));
        float dx=local.x-spill.x+(fleck-.5)*.63+(grit-.5)*.28;
        float glint=.32/(1.+dx*dx*28.)+.054/(1.+dx*dx*2.);
        damp+=spill.yzw*glint*lengthwise*aperture*(.2+lake*.8)*(.34+grit);
      }
      gl_FragColor=vec4(mix(base,damp,wet),1.);
      #include <colorspace_fragment>
    }`
};

export function buildRoad(scene,spill){
  const road=new Reflector(new T.PlaneGeometry(24,32),{
    textureWidth:512,textureHeight:512,multisample:0,clipBias:.001,shader
  });
  // A compact unsigned target also works on phones without float render targets.
  road.getRenderTarget().texture.type=T.UnsignedByteType;
  road.position.set(0,-.003,2);
  road.rotation.x=-Math.PI/2;
  const uniforms=road.material.uniforms;
  uniforms.spill.value=spill;
  road.material.map=uniforms.ground.value=print(1536,2048,pavement);
  const reflect=road.onBeforeRender;
  const view=new T.Matrix4(),current=new T.Matrix4();
  let dirty=true;
  road.onBeforeRender=function(renderer,world,camera){
    if(!uniforms.wet.value)return;
    current.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!dirty && view.equals(current))return;
    view.copy(current);
    dirty=false;
    reflect.call(this,renderer,world,camera);
  };
  scene.add(road);
  return {
    update(amount,clock){
      uniforms.wet.value=amount;
      uniforms.clock.value=clock;
    },
    wet:()=>uniforms.wet.value>0,
    invalidate(){dirty=true;}
  };
}
