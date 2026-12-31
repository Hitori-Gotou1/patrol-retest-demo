import * as T from 'three';
import { seeded } from './coastSky.js';

// Generate one seamless caustic field. The two channels carry the light
// trapped between refracted cells and the quieter pooled light inside.
export function ripples(){
  const size=256,rand=seeded(194),cells=10;
  const data=new Uint8Array(size*size*2);
  const grain=Array.from({length:cells*cells},()=>[rand()*.74+.13,rand()*.74+.13]);
  for(let i=0;i<size*size;i++){
    const u=(i%size)/size,v=Math.floor(i/size)/size;
    const x=u*cells+.33*Math.sin(6*Math.PI*v)+.118*Math.sin(18*Math.PI*v);
    const y=v*cells+.27*Math.cos(4*Math.PI*u)+.112*Math.cos(18*Math.PI*(u+v));
    let first=10,next=10;
    for(let a=Math.floor(x)-1;a<=Math.floor(x)+1;a++){
      for(let b=Math.floor(y)-1;b<=Math.floor(y)+1;b++){
        const [j,k]=grain[(a+cells)%cells+cells*((b+cells)%cells)];
        const d=(x-a-j)**2+(y-b-k)**2;
        if(d<first){next=first;first=d;}
        else if(d<next)next=d;
      }
    }
    const delta=Math.sqrt(next)-Math.sqrt(first);
    data[2*i]=Math.round(255*Math.pow(1+7.8*delta,-2.3));
    data[2*i+1]=Math.round(255*Math.min(1,Math.sqrt(first)));
  }
  const map=new T.DataTexture(data,size,size,T.RGFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const seaFunctions=`
  uniform sampler2D caustics;
  uniform float dark;
  uniform vec2 drift;
  float lightNet(vec2 p){
    vec2 r=texture2D(caustics,p+drift*.057).rg;
    vec2 s=texture2D(caustics,p.yx*.84-drift.yx*.084+r.g*.019).rg;
    return r.r*s.r*.62+(r.r+s.r)*.19;
  }`;

export function ocean(scene){
  const map=ripples();
  const dark={value:0},drift={value:new T.Vector2(0,1)};
  const uniforms={caustics:{value:map},dark,drift};
  const backdrop=new T.Mesh(new T.SphereGeometry(10,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      ${seaFunctions}
      void main(){
        vec3 d=normalize(ray);
        float h=smoothstep(-.42,.91,d.y);
        vec3 low=mix(vec3(.018,.099,.224),vec3(.026,.012,.125),dark);
        vec3 high=mix(vec3(.047,.842,.938),vec3(.044,.153,.493),dark);
        vec3 col=mix(low,high,pow(h,.76));
        vec3 source=normalize(vec3(.34,.69,-.9));
        float sun=max(0.,dot(source,d));
        float scatter=pow(sun,5.);
        col+=mix(vec3(.096,.288,.34),vec3(.096,.084,.264),dark)*scatter;
        vec2 q=d.xz/(1.38-d.y);
        vec2 rayUV=q*vec2(.64,.27)+d.y*.11;
        float a=texture2D(caustics,rayUV+.021*drift).g;
        float b=texture2D(caustics,rayUV*vec2(3.5,.19)+drift*.019).g;
        float dust=smoothstep(.28,.96,.54*a+.46*b);
        col+=mix(vec3(.31,.278,.19),vec3(.14,.17,.32),dark)*dust*(.23+.77*scatter);
        if(d.y>.075){
          vec2 uv=d.xz/max(.06,d.y);
          float foam=lightNet(uv*.39);
          float rip=texture2D(caustics,uv*.675-drift*.05).g;
          vec3 surf=mix(vec3(.033,.22,.38),vec3(.045,.11,.26),dark);
          col+=surf*(foam*2.67+rip-.62)*smoothstep(.075,.61,d.y);
          col+=mix(vec3(.91,.87,.65),vec3(.26,.47,.84),dark)*
            pow(sun,38.)*(.38+foam*1.45);
        }
        gl_FragColor=vec4(col,1.);
      }`
  }));
  backdrop.frustumCulled=false;backdrop.renderOrder=80;
  scene.add(backdrop);

  // Light projected from above lands on the fish as well as the walkway.
  // Share a single program between static reef cells and moving animals.
  function glaze(material){
    if(!material.isMeshLambertMaterial||material.userData.sea)return;
    material.userData.sea=true;
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader='varying vec3 seaPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 at=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          at=instanceMatrix*at;
        #endif
        seaPoint=(modelMatrix*at).xyz;`);
      shader.fragmentShader=seaFunctions+'\nvarying vec3 seaPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 p=seaPoint;
        float filigree=lightNet((p.xz+p.y*vec2(-.29,.41))*.135);
        float reach=clamp((p.y+4.)*.2,.15,1.);
        float caustic=reach*filigree*filigree;
        outgoingLight+=caustic*(.4+diffuseColor.rgb*2.2)*mix(vec3(.51,.99,1.),vec3(.07,.18,.63),dark);
        float rim=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
        outgoingLight+=vec3(.03,.19,.24)*rim*reach*(1.-dark*.54);
        outgoingLight+=diffuseColor.rgb*vec3(.17,.085,.12)*(1.+dark*.45);
        #include <opaque_fragment>`);
    };
  }
  scene.fog=new T.FogExp2(0x087e9e,.041);
  const day=new T.Color(0x086e99),night=new T.Color(0x141459);
  const sky=new T.HemisphereLight(0xaeedff,0x607597,2.2);
  const sun=new T.DirectionalLight(0xfff4ce,2.34);
  sun.position.set(2,6,-2.6);
  scene.add(sky,sun);
  const ice=new T.Color(0xabf7ff),violet=new T.Color(0x766bff);
  const yellow=new T.Color(0xfff4d8),cyan=new T.Color(0x68edff);
  const ember=new T.PointLight(0xffb864,7.1,7.15,1.62);
  ember.position.set(.73,2.6,6.3);scene.add(ember);
  return {
    glaze,
    update(t,look){
      dark.value=look;drift.value.set(Math.sin(t),Math.cos(t));
      scene.fog.color.lerpColors(day,night,look);
      sky.intensity=1.99-.65*look;sun.intensity=2.22-.66*look;
      sky.color.lerpColors(ice,violet,look);sun.color.lerpColors(yellow,cyan,look);
    },
    dispose:()=>map.dispose()
  };
}
