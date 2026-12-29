import * as T from 'three';
import { buildFairground, cabinAt, carousel } from './fairground.js';
import { tableAt } from './practiceTable.js';
import { pitchColors } from './tapes.js';

// Render the real bedroom through a shallow-focus lens. Only the distant
// scenery needs a small colour target. The foreground stays at native resolution.
function backdrop(){
  const target=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const uniforms={room:{value:target.texture},blur:{value:new T.Vector2()},night:{value:0}};
  const material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`uniform sampler2D room;
      uniform vec2 blur;
      uniform float night;
      varying vec2 coord;
      void main(){
        vec3 sum=vec3(0.);
        float weight=0.;
        vec2 d=vec2(.0,1.);
        for(int i=0;i<13;i++){
          vec3 col=textureLod(room,coord+blur*d*sqrt(float(i)/13.),1.6).rgb;
          float w=1.+2.*col.r*col.g;
          sum+=w*col;
          weight+=w;
          d=mat2(-.73737,.67549,-.67549,-.73737)*d;
        }
        vec3 sky=sum/weight;
        vec3 twilight=mix(vec3(.61,.54,.64),vec3(.087,.078,.25),night);
        vec2 corner=coord-.5;
        vec3 tint=sky*twilight*(1.-1.05*dot(corner,corner));
        gl_FragColor=vec4(tint+vec3(.008,.003,.021),1.);
        #include <colorspace_fragment>
      }`});
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),material);
  screen.frustumCulled=false;
  screen.renderOrder=-1000;
  return {target,uniforms,screen};
}

function carriage(camera){
  const frame=new T.Group();
  camera.add(frame);
  const paint=new T.MeshBasicMaterial(),gold=new T.MeshBasicMaterial({color:'#e29649'});
  const trim=new T.MeshBasicMaterial({color:'#562848'}),pearl=new T.MeshBasicMaterial({color:'#ffe8ae'});
  function part(geometry,m,x,y,z){
    const mesh=new T.Mesh(geometry,m);
    mesh.position.set(x,y,z);
    frame.add(mesh);return mesh;
  }
  for(const s of [-1,1]){
    part(new T.BoxGeometry(.16,2.4,.1),trim,1.02*s,0,-1);
    part(new T.BoxGeometry(.14,2.4,.11),paint,1.031*s,0,-.99);
    part(new T.BoxGeometry(.027,2.4,.027),gold,.932*s,0,-.974);
    for(let j=-2;j<=2;j++)part(new T.SphereGeometry(.011,9,6),pearl,.917*s,j*.277,-.925);
  }
  for(const [height,z,m] of [[.85,-.97,gold],[.88,-.966,trim],[.91,-.962,paint]]){
    const arch=new T.Shape();
    arch.moveTo(-.94,.33);arch.quadraticCurveTo(-.89,height,-.46,height);
    arch.lineTo(.46,height);arch.quadraticCurveTo(.89,height,.94,.33);
    arch.lineTo(.94,1.1);arch.lineTo(-.94,1.1);arch.closePath();
    part(new T.ShapeGeometry(arch),m,0,0,z);
  }
  for(const [y,h,m] of [[-.94,.33,paint],[-.81,.075,trim],[-.786,.019,gold],[-.851,.013,gold]]){
    part(new T.BoxGeometry(2.4,h,.09),m,0,y,-1);
  }
  for(let i=-4;i<=4;i++){
    part(new T.SphereGeometry(.017,10,8),pearl,i*.164,.84-Math.max(0,Math.abs(i)-2)**2*.024,-.925);
  }
  part(new T.BoxGeometry(.006,.26,.006),gold,.57,.739,-.94);
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.028:.06;
    if(!i)shape.moveTo(0,r);
    else shape.lineTo(Math.sin(a)*r,Math.cos(a)*r);
  }
  const charm=part(new T.ShapeGeometry(shape),pearl,.57,.587,-.94);
  return (state,tangent,aspect)=>{
    frame.visible=state.view==='ride';
    if(!frame.visible)return;
    paint.color.set(pitchColors[state.notes[state.seat]]||'#8b78aa').multiplyScalar(.56);
    frame.scale.set(tangent*aspect*.023,tangent*.023,.023);
    charm.scale.x=1/aspect;
    charm.rotation.z=.14*Math.sin(state.phase*8*Math.PI);
  };
}

export function buildParkLens(room,table){
  const set=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1,.001,24);
  const {screen,target,uniforms}=backdrop();
  const cabin=carriage(camera);
  const sky=new T.HemisphereLight(0xffe6ff,0xffc9b4,1.76);
  const sun=new T.DirectionalLight(0xfff7d7,2.11);
  const rim=new T.DirectionalLight(0xff9aad,1.6);
  sun.position.set(3,6,4);rim.position.set(-2,3,-1);
  const fair=buildFairground();
  const origin=new T.Vector3(tableAt.x,tableAt.y+.007,tableAt.z);
  fair.root.position.copy(origin);
  fair.root.rotation.y=tableAt.angle;
  fair.root.scale.setScalar(.001);
  set.add(sky,sun,rim,camera,screen,fair.root);
  const axis=new T.Vector3(0,1,0),aim=new T.Vector3();
  const world=v=>v.multiplyScalar(.001).applyAxisAngle(axis,tableAt.angle).add(origin);
  const day=new T.Color('#fff4cf'),evening=new T.Color('#a5b4ff');
  let cached='';
  function open(notes){
    set.add(table);
    fair.paint(notes);
    cached='';
  }
  function close(){
    room.add(table);
    target.dispose();
    cached='';
  }
  function render(renderer,aspect,state,rise=1,night=+state.night){
    const {phase,seat,view,yaw,pitch,zoom}=state;
    const riding=view==='ride',merry=view==='horses';
    fair.arrange(phase,seat,night,rise);
    fair.cabins.forEach((car,i)=>{car.visible=!riding||i!==seat;});
    let tangent;
    if(riding){
      const p=cabinAt(seat,phase);
      const angle=Math.atan2(carousel.x-p.x-9,carousel.z-p.z-18)+yaw;
      const slope=Math.atan2(128-p.y,Math.hypot(carousel.x-p.x,carousel.z-p.z-30))+pitch;
      camera.position.set(p.x,p.y-27,p.z+30);
      aim.set(Math.sin(angle),Math.tan(slope),Math.cos(angle)).multiplyScalar(250).add(camera.position);
      tangent=Math.max(.78,.67/aspect);
    }else{
      const distance=(merry?404:820)+(1-rise)*280;
      const tilt=(merry?.135:aspect<.9?.435:.304)+pitch+(1-rise)*.55;
      const azimuth=(merry?.63:aspect<.9?.055:.135)+yaw;
      const spread=merry?Math.max(342,292/aspect):Math.max(668,758/aspect);
      aim.set(merry?carousel.x:0,(merry?94:128)*rise,merry?carousel.z:0);
      camera.position.set(Math.sin(azimuth)*Math.cos(tilt),Math.sin(tilt),Math.cos(azimuth)*Math.cos(tilt))
        .multiplyScalar(distance).add(aim);
      tangent=spread/(merry?808:1640);
    }
    tangent/=zoom;
    camera.fov=2*Math.atan(tangent)*180/Math.PI;
    camera.aspect=aspect;camera.updateProjectionMatrix();
    world(camera.position);
    camera.lookAt(world(aim));
    camera.updateMatrixWorld();
    cabin(state,tangent,aspect);
    sun.color.lerpColors(day,evening,night);
    sun.intensity=1.74-night*.22;
    sky.intensity=1.47-night*.23;
    rim.intensity=1.3+night*.5;
    uniforms.night.value=night;
    const blur=riding?.008:.018;
    uniforms.blur.value.set(blur/aspect,blur);
    const key=[view,aspect,yaw,pitch,zoom,rise,riding?phase:0,riding?seat:0].join('/');
    if(cached!==key){
      const h=Math.round(Math.min(430,540/aspect));
      target.setSize(Math.round(h*aspect),h);
      renderer.setRenderTarget(target);
      try{renderer.render(room,camera);}
      finally{renderer.setRenderTarget(null);}
      cached=key;
    }
    renderer.render(set,camera);
  }
  function pick(ray,x,y){
    ray.setFromCamera({x,y},camera);
    for(const hit of ray.intersectObject(fair.root,true)){
      if(hit.object.material.transparent)continue;
      for(let obj=hit.object;obj;obj=obj.parent){
        const index=fair.cabins.indexOf(obj);
        if(index!==-1)return index;
        if(obj===fair.merry)return 'horses';
      }
      break;
    }
    return null;
  }
  return {open,close,render,pick,dispose(release){close();release(set);}};
}
