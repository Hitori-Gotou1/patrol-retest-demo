import * as T from 'three';
import { print } from './prints.js';

// A wet pane in the window frame, not a screen-space filter. Use the painted
// night as the source of each refracted droplet. Furniture and curtains still
// occlude the pane, and the droplets scale naturally with viewing distance.
const vertexShader = `
varying vec2 pane;
void main() {
  pane=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader = `
uniform sampler2D viewMap;
uniform float clockTime, blend;
varying vec2 pane;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
// xy normal and z thickness of a bead. Long drops collect, release, and
// leave a short tapered trace instead of translating the whole texture.
vec3 beads(vec2 p, float speed){
  vec2 cell=floor(p);
  float seed=hash(cell);
  float t=fract(clockTime*speed*(.6+seed*.8)+seed*13.);
  float fall=smoothstep(.13,.9,t);
  float size=.042+.103*seed;
  float growth=smoothstep(.0,.15,t)*(1.-smoothstep(.82,1.,t));
  vec2 d=fract(p)-vec2(.2+.60*fract(seed*31.)+.024*sin(t*8.),.78-.6*fall);
  float streak=(1.-smoothstep(.0,.023,abs(d.x+.015*sin(d.y*31.))))
    *smoothstep(.0,.13,d.y)*(1.-smoothstep(.13,.44,d.y))*growth*fall;
  vec2 n=vec2(d.x,d.y*(d.y>0.?.64:.96))/size;
  float weight=(1.-smoothstep(.64,1.,dot(n,n)))*growth;
  return vec3(n*weight,weight+.32*streak);
}
void main(){
  vec2 p=pane*vec2(1.82,1.);
  vec3 drop=beads(p*14.,.24)+beads(p*31.+3.2,.06);
  float shine=pow(max(0.,dot(drop.xy,vec2(-.56,-.83))),4.);
  vec2 bent=pane+drop.xy*vec2(.012,.021);
  vec3 light=texture2D(viewMap,bent).rgb;
  light=light*(1.-.44*min(drop.z,1.)) + (.38*shine+.04*drop.z)*vec3(.74,.88,1.);
  // Fine, oblique rain behind the beads. Group by column so adjacent
  // streaks fall at different speeds. No displacement outside the window.
  vec2 line=vec2((p.x-.22*p.y)*79.,p.y*4.);
  line.y+=clockTime*(1.9+hash(vec2(floor(line.x),1.))*1.4);
  float id=hash(floor(line));
  float x=fract(line.x)-.1-.8*fract(id*41.);
  float y=fract(line.y)-.5;
  float trace=(1.-smoothstep(.01,.075,abs(x)))*(1.-smoothstep(.0,.25,abs(y)));
  light+=vec3(.35,.53,.67)*trace*id*id*.29;
  gl_FragColor=vec4(light,blend);
  #include <colorspace_fragment>
}`;

export function wetWindow(scene,kit,frame,paint){
  let pane, from=0, target=0, started=0, drawn=false;
  const uniforms={viewMap:{value:null},clockTime:{value:0},blend:{value:0}};
  function set(on){
    if(target===Number(on))return;
    if(!pane){
      const [x,y,z,w,h,angle]=frame;
      const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false});
      // Share the regular scene disposal path for the lazily painted plate.
      material.map=uniforms.viewMap.value=print(1536,Math.round(1536*h/w),paint);
      pane=kit.panel(x,y,z,w,h,material,angle,0,scene);
      pane.onBeforeRender=()=>{drawn=true;};
    }
    from=uniforms.blend.value;
    target=Number(on);
    started=performance.now();
  }
  function advance(now,reduced){
    drawn=false;
    if(!pane)return false;
    const t=reduced?1:T.MathUtils.smoothstep(now-started,0,520);
    if(t===1)started=-Infinity; // A restored room must not restart the fade on the next tick.
    uniforms.blend.value=T.MathUtils.lerp(from,target,t);
    pane.visible=uniforms.blend.value>0;
    if(!reduced && Number.isFinite(now))uniforms.clockTime.value=now/1000;
    return t<1;
  }
  return {set,advance,visible:()=>drawn,amount:()=>uniforms.blend.value};
}
