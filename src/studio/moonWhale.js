import * as T from 'three';
import { seeded } from './coastSky.js';
import { whaleRig } from './whaleRig.js';
import { print } from './prints.js';
import { arrival, crossing } from './moonLayout.js';
import { range, ease } from './diveLayout.js';

const {PI,sin,cos}=Math,tau=PI*2;
function atlas(c,w,h){
  const rnd=seeded(65);
  const base=c.createLinearGradient(0,0,0,h);
  for(const [p,color] of [[0,'#ffebbc'],[.184,'#88daeb'],[.219,'#166890'],[.285,'#102965'],
    [.38,'#37276e'],[.5,'#195895'],[.62,'#37276e'],[.715,'#102965'],[.781,'#166890'],[.816,'#88daeb'],[1,'#ffebbc']]){
    base.addColorStop(p,color);
  }
  c.fillStyle=base;c.fillRect(0,0,w,h);
  for(const side of [-1,1]){
    c.save();
    c.translate(0,side<0?h:0);c.scale(1,side);
    for(let i=0;i<21;i++){
      const v=(21-i)/21;
      c.beginPath();c.moveTo(.29*w,0);
      c.bezierCurveTo(w*.55,0,w*.53,h*.20*v,w*.697,h*.205*v);
      c.quadraticCurveTo(.846*w,.177*h*v,w,.282*h*v);
      c.lineTo(w,0);c.closePath();
      c.fillStyle=i?'#ffefcd':'#ffbf67';c.fill();
      c.lineWidth=i?2:5;c.strokeStyle=i?'#68acd0':'#ffecad';c.stroke();
    }
    for(let i=0;i<1700;i++){
      const x=rnd()*w,y=(.232+rnd()*.253)*h;
      c.fillStyle=['#61dbff','#ffffff','#8dd4ff77','#fff5bbba'][i%4];
      c.beginPath();c.arc(x,y,.51+rnd()**3*3,0,tau);c.fill();
    }
    const path=[[.147,.379],[.265,.294],[.338,.403],[.461,.291],[.589,.333],[.647,.447],[.719,.312],[.816,.388]];
    c.beginPath();
    for(const [u,v] of path)c.lineTo(u*w,v*h);
    c.strokeStyle='#ffda7e';c.lineWidth=2.7;c.stroke();
    for(const [u,v] of path){
      c.save();c.translate(u*w,v*h);c.fillStyle='#fff4a6';
      c.shadowBlur=25;c.shadowColor='#ffb53b';
      c.beginPath();c.moveTo(0,-27);c.lineTo(7,-7);c.lineTo(23,0);c.lineTo(7,7);
      c.lineTo(0,27);c.lineTo(-7,7);c.lineTo(-23,0);c.lineTo(-7,-7);c.fill();
      c.restore();
    }
    c.restore();
  }
}
function silk(color,map=null){
  const fabric=new T.MeshLambertMaterial({color,map,side:T.DoubleSide,fog:false});
  fabric.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);
      outgoingLight+=diffuseColor.rgb*.74+rim*vec3(.18,.85,1.);
      #include <opaque_fragment>`);
  };
  return fabric;
}
function stardust(group){
  const rnd=seeded(726),a=[],seeds=[];
  for(let i=0;i<670;i++){
    const r=rnd()**.77,v=rnd()*tau;
    a.push(-rnd()*16,r*cos(v),r*sin(v));
    seeds.push(rnd(),rnd());
  }
  const geo=new T.BufferGeometry(),time={value:0};
  geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,2));
  const wake=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec2 seed;
      uniform float time;
      varying vec3 tint;
      void main(){
        float span=mod(-position.x+time*17.,16.);
        vec3 p=vec3(-4.8-span,position.y*(.52+.15*span)+.53*sin(5.*time-.58*span),position.z*2.);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((21.+seed.y*125.)/max(1.,-v.z),1.,12.);
        tint=mix(vec3(.18,.91,1.),vec3(1.,.73,.27),seed.x)*(1.-span/16.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=abs(gl_PointCoord-.5);
        float light=max(0.,1.-length(p)*2.);
        gl_FragColor=vec4(tint,light*light*3.);
      }`
  }));
  wake.frustumCulled=false;group.add(wake);
  return t=>{time.value=t;};
}
export function celestialWhale(scene){
  const {body,tail,fins}=whaleRig(scene,{
    navy:silk('#26518a'),ivory:silk('#a5fff4'),blue:silk('#ffc467'),black:new T.MeshBasicMaterial({color:'#080f29'}),
    coat:silk(0xffffff,print(1536,768,atlas))
  });
  return {body,tail,fins};
}
export function starWhale(scene){
  const {body,tail,fins}=celestialWhale(scene);
  const wake=stardust(body);
  body.scale.setScalar(1.065);
  return t=>{
    const u=range(t,arrival,crossing),v=range(t,crossing,1);
    body.visible=t>arrival&&t<1;
    if(!body.visible)return;
    const a=u+v;
    body.position.set(5.47-34*(1-u)**2+53*v*v,4.439-11.9*(1-u)**2+v*8.85,
      -19.81+3.8*sin((a-1)*PI));
    body.rotation.set(.14+.244*cos(a*6),-.13+.233*sin(a*4),.104+.215*(1-u)+.18*sin(PI*v),'YZX');
    tail.rotation.z=.36*sin(a*7.3)-.22;
    for(const [i,fin] of fins.entries())fin.rotation.x=(i?1:-1)*(.196+.406*sin(a*6.5));
    wake(a);
  };
}
