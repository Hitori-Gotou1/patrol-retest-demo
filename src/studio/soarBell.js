import * as T from 'three';
import { createKit } from './kit.js';
import { enamel, letter } from './coastArt.js';

const {PI,sin,cos}=Math;
const tau=2*PI;

function shell(color){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(color)},power:{value:0}},
    vertexShader:`
      varying vec3 n;
      varying vec3 eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 eye;
      uniform vec3 tint;
      uniform float power;
      void main(){
        vec3 v=normalize(n);
        float rim=pow(1.-abs(dot(v,normalize(eye))),2.);
        vec3 sky=mix(tint,vec3(.38,.91,1.),smoothstep(.17,.93,v.y));
        float flash=pow(max(0.,dot(v,normalize(vec3(-.55,.55,1.)))),37.);
        vec3 glaze=mix(sky,vec3(1.),rim)+flash*.94+power*.31;
        float a=.38+rim*.62+flash+power*.235;
        gl_FragColor=vec4(glaze,a);
        #include <colorspace_fragment>
      }`
  });
}

function burst(parent,bell){
  const petals=bell.id==='bloom',wind=bell.id==='mill';
  const pieces=new T.InstancedMesh(new T.OctahedronGeometry(1,petals?1:0),
    new T.MeshBasicMaterial(),84);
  const pose=new T.Object3D();
  for(let i=0;i<pieces.count;i++){
    pieces.setColorAt(i,new T.Color([bell.ink,'#fff7be',petals?'#ffdae9':wind?'#fc8533':'#80cdff'][i%3]));
  }
  pieces.frustumCulled=false;
  parent.add(pieces);
  return t=>{
    pieces.visible=t>0&&t<1;
    if(!pieces.visible)return;
    for(let i=0;i<pieces.count;i++){
      const a=i*2.4+.62*t;
      const r=2+(1-(1-t)**3)*(7+i%13);
      const size=.45*sin(PI*t)**.563;
      pose.position.set(r*sin(a),r*cos(a)+t*(11-17*t),2+(i%9)*t);
      pose.scale.set(size*(petals?.744:.478),size*(wind?1.8:1),size*.347);
      pose.rotation.set(a+8*t,cos(i+9*t),2*a+10*t);
      pose.updateMatrix();
      pieces.setMatrixAt(i,pose.matrix);
    }
    pieces.instanceMatrix.needsUpdate=true;
  };
}

export function glassBell(scene,item){
  const {ink,x,y,z,yaw,mark}=item;
  const root=new T.Group(),swing=new T.Group();
  root.position.set(x,y,z);root.rotation.y=yaw;
  scene.add(root);root.add(swing);
  const {fixed,mesh,lit,rod,panel,bake}=createKit();
  const rim=lit('#ffcf6d'),white=lit('#fffce4'),copper='#853953';
  const glass=shell(ink),fire=lit(ink);
  const bulb=mesh(fixed,new T.SphereGeometry(3.51,44,26,0,tau,0,2.003),glass,0,0,0);
  bulb.renderOrder=2;
  for(const [height,radius,width,paint] of [[-1.46,3.241,.114,copper],[-1.34,3.284,.088,rim],
    [-1.01,3.381,.046,white],[2.828,2.102,.091,rim],[3.31,1.22,.171,copper],[3.51,.89,.09,rim]]){
    mesh(fixed,new T.TorusGeometry(radius,width,6,52),paint,0,height,0).rotation.x=PI/2;
  }
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    mesh(fixed,new T.OctahedronGeometry(.217),white,3.51*sin(a),-.56,3.51*cos(a)).scale.y=1.6;
  }
  rod(0,3.58,0,.49,.7,copper);
  mesh(fixed,new T.TorusGeometry(.77,.165,8,24),rim,0,4.55,0);
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++){
      const plume=mesh(fixed,new T.SphereGeometry(.36,12,8),i===1?fire:white,sign*(2.22-i*.29),5.62-i*.608,0);
      plume.scale.x=5-i*.96;
      plume.rotation.z=sign*(.48-.179*i);
    }
  }
  mesh(fixed,new T.OctahedronGeometry(.642),fire,0,5.671,0).scale.y=1.467;
  rod(0,.562,0,.081,5.74,copper);
  rod(-1.129,-2.831,0,.063,2.71,copper).rotation.z=-1.096;
  mesh(fixed,new T.OctahedronGeometry(1.11,1),fire,0,.12,0).scale.y=1.38;
  rod(-2.26,-3.40,0,.29,.51,rim).rotation.z=-1.096;
  const tag=enamel(128,272,c=>{
    c.fillStyle=ink;c.fillRect(0,0,128,272);
    c.fillStyle='#fff4ce';c.fillRect(10,9,108,254);
    c.fillStyle=copper;c.fillRect(24,21,80,7);c.fillRect(24,241,80,7);
    letter(c,mark,64,164,92,'#561a39','serif');
  });
  tag.side=T.DoubleSide;
  panel(-4.32,-4.351,0,1.961,4.163,tag).rotation.z=-1.104;
  bake(24);swing.add(fixed);
  const crown=mesh(root,new T.TorusGeometry(4.48,.063,6,60),rim,0,.38,-.448);
  const scatter=burst(root,item);
  return (lit,t,dusk)=>{
    const flick=sin(t*5*PI)*(1-t)**2;
    swing.rotation.z=-.077+.615*flick;
    swing.rotation.y=.13*sin(t*tau);
    crown.visible=lit;
    fire.color.set(lit?'#ffffc1':ink);
    glass.uniforms.power.value=lit?1+.86*sin(t*PI):dusk*.17;
    scatter(t);
  };
}
