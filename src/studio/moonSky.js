import * as T from 'three';
import { print } from './prints.js';
import { seeded } from './coastSky.js';
import { ripples } from './reefOcean.js';

const tau=Math.PI*2;
function stars(c,w,h){
  const rnd=seeded(641);
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<17500;i++){
    const x=rnd()*w,band=h*(.355-.18*Math.sin((x/w-.51)*tau));
    const y=i<9700?rnd()*h*.71:band+(rnd()+rnd()+rnd()-1.5)*164;
    const bright=i%173===0;
    const r=bright?1.25+rnd()*1.08:.37+rnd()**4*.95;
    c.fillStyle=['#ffbb89','#bffaff','#ffdafa','#adbfff','#ffecbf'][i%5];
    c.globalAlpha=bright?1:.24+.68*rnd();
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    if(!bright)continue;
    for(let j=1;j<=7;j++){
      c.globalAlpha=.21/j;
      c.beginPath();c.arc(x,y,r*(1+j*.69),0,tau);c.fill();
    }
    c.globalAlpha=.82;
    c.beginPath();
    for(let j=0;j<8;j++){
      const a=j*tau/8,d=j%2?1:r*(j%4?5:3);
      c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
    }
    c.fill();
  }
}
function lunar(c,w,h){
  const rnd=seeded(899);
  c.fillStyle='#fff3c7';c.fillRect(0,0,w,h);
  const patch=(x,y,r,ink)=>{
    c.fillStyle=ink;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  };
  for(const [x,y,r] of [[.32,.33,.19],[.58,.15,.074],[.8,.36,.106],[.66,.66,.2],[.81,.76,.15],[.3,.58,.09]]){
    for(let i=0;i<58;i++){
      const a=rnd()*tau,d=r*Math.sqrt(rnd());
      patch(w*(x+d*Math.cos(a)),h*(y+d*Math.sin(a)),r*w*(.1+rnd()*.69),'#f7ab590e');
    }
  }
  for(let i=0;i<580;i++){
    const x=rnd()*w,y=rnd()*h,r=1+rnd()**5*19;
    patch(x,y,r,'#ffc06854');patch(x+r*.1,y+r*.17,r*.87,'#fff4cd8c');
  }
}

export function skyDome(scene){
  const water=ripples(),glitter=print(3584,1792,stars),moon=print(512,512,lunar);
  glitter.wrapS=T.RepeatWrapping;
  moon.colorSpace=glitter.colorSpace=T.NoColorSpace;
  const sky={value:0},time={value:0};
  const sphere=new T.Mesh(new T.SphereGeometry(10,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sky,time,water:{value:water},stars:{value:glitter},lunar:{value:moon}},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      uniform sampler2D water,stars,lunar;
      uniform float sky,time;
      varying vec3 ray;
      float field(vec2 p){return texture2D(water,p).g;}
      float haze(vec2 p){
        return .47*field(p)+.28*field(p*2.55)+.16*field(p*5.14)+.09*field(p*11.);
      }
      vec3 lagoon(vec3 d){
        float sun=max(0.,dot(normalize(vec3(.34,.84,-1.)),d));
        vec3 col=mix(vec3(.008,.056,.22),vec3(.048,.68,.95),smoothstep(-.31,.83,d.y));
        vec2 uv=d.xz/(1.17-d.y);
        float beam=field(uv*vec2(.67,.084)+time*.035);
        col+=vec3(.31,.65,.77)*pow(sun,6.)*(.21+.55*beam);
        if(d.y>.055){
          vec2 q=d.xz/max(.07,d.y);
          vec2 net=texture2D(water,q*.335+time*.21).rg;
          float n=texture2D(water,q.yx*.31-net.g*.018-time*.23).r;
          col+=vec3(.26,.41,.47)*(net.r+n+net.g*.59-.45)*smoothstep(.055,.52,d.y);
        }
        return col;
      }
      vec3 night(vec3 d){
        float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
        vec2 coords=vec2(a/6.283185+.5,h/3.14159+.5);
        float y=h-.014*sin(a*4.);
        vec3 col=mix(vec3(.224,.104,.32),vec3(.056,.127,.343),smoothstep(-.22,.18,y));
        col=mix(col,vec3(.015,.022,.132),smoothstep(.21,1.23,y));
        vec2 q=d.xz*.32+d.y*vec2(.48,.215);
        float grain=haze(q+vec2(time*.012,0.));
        float band=h-.456-.56*sin(a-.063);
        float dust=exp(-band*band*24.)*smoothstep(.06,.45,h);
        col+=vec3(.215,.225,.449)*dust*grain;
        // Several folded curtains share one moving origin along the horizon.
        float curve=.285+.108*sin(a*4.+time*2.)+.047*cos(9.*a-time*3.);
        float v=h-curve+.056*(grain-.5);
        float rays=field(d.xz*.57+vec2(time*.042,h*.031));
        float arc=smoothstep(-.065,.018,v)*exp(-max(0.,v)*5.2);
        vec3 ribbons=mix(vec3(.027,.835,.732),vec3(.64,.21,.902),smoothstep(.05,.32,v));
        col+=ribbons*arc*(.09+.29*rays+.18*grain)*(.7+.3*sin(a*6.));
        col+=texture2D(stars,coords).rgb*(.89+.18*sin(27.*a+time*8.))*smoothstep(-.08,.13,h);
        float cloud=haze(d.xz*vec2(.18,.5)+vec2(h*.12,h*.86)-time*.062);
        float mist=exp(-abs(h+.042)*6.7);
        col+=vec3(.88,.324,.205)*mist*(.41+cloud);
        col+=vec3(.29,.145,.295)*smoothstep(.54,.82,cloud)*exp(-abs(h+.08)*3.);
        vec3 axis=normalize(vec3(.245,.399,-1.));
        vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));
        vec2 disc=vec2(dot(d,side),dot(d,cross(side,axis)))/.114;
        float r=length(disc);
        if(dot(axis,d)>0.){
          col+=vec3(1.,.45,.171)*(.62*exp(-r*1.17)+.39*exp(-abs(r-1.)*6.));
          col=mix(col,texture2D(lunar,disc*.5+.5).rgb,1.-smoothstep(.99,1.004,r));
        }
        return col;
      }
      void main(){
        vec3 d=normalize(ray);
        vec3 col=vec3(0.);
        if(sky<1.)col=lagoon(d);
        if(sky>0.)col=mix(col,night(d),sky);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sphere.frustumCulled=false;sphere.renderOrder=90;scene.add(sphere);
  return {
    update(t,value){sky.value=value;time.value=t;},
    dispose(){water.dispose();glitter.dispose();moon.dispose();}
  };
}
