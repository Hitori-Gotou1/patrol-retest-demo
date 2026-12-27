import * as T from 'three';
import { goldfish } from './goldfish.js';
import { windowGroup, buildWindow } from './fishWindow.js';
import { feedDuration, fishFrame, fishPose, swimPeriod } from './shoal.js';
import { fishWindow } from './streetLayout.js';

export function buildAquarium(kit,scene,invalidate){
  const tank=windowGroup(scene),windowView=buildWindow(kit,tank);
  const fish=[0,1,2].map(goldfish);
  tank.add(...fish);
  const foam=new T.InstancedMesh(new T.TorusGeometry(1,.095,4,14),kit.lit('#bbffff'),46);
  tank.add(foam);
  const particle=new T.Object3D();
  const pellets=new T.InstancedMesh(new T.IcosahedronGeometry(.024,1),kit.lit('#ffe26d'),3);
  // The cluster starts empty and can move to either end. A bounding sphere
  // derived from its first draw would keep later grains culled.
  pellets.boundingSphere=new T.Sphere(new T.Vector3(0,1.68,-.54),1.28);
  tank.add(pellets);
  const ring=kit.mesh(tank,new T.TorusGeometry(1,.018,4,40),kit.lit('#ffffcd'),0,2.135,-.54);
  ring.rotation.x=Math.PI/2;
  const fresh=()=>({time:0,age:feedDuration,drop:0,light:0,sunset:false});
  let dirty=false,frame=fresh(),last=null,frozen=false,active=false;
  const bounds=new T.Box3(new T.Vector3(6.64,.61,4.54),new T.Vector3(6.69,2.21,7.94));

  function paint(){
    dirty=false;
    const {time,age,drop}=frame;
    windowView(frame.light,frame.time);
    let count=0;
    for(const [i,body] of fish.entries()){
      const {x,y,z,yaw,pitch,size,phase}=fishPose(i,frame);
      body.position.set(x,y,z);
      body.rotation.set(0,yaw,pitch*Math.cos(yaw),'YXZ');
      body.scale.setScalar(size);
      body.sway(phase);
      const end=1.85+i*.42;
      if(age<end){
        particle.position.set(drop+.028*Math.sin(i*3+age*4),2.15-(.267+i*.347)*age/end,-.54);
        particle.scale.setScalar(1);
        particle.updateMatrix();pellets.setMatrixAt(count++,particle.matrix);
      }
    }
    pellets.count=count;
    pellets.instanceMatrix.needsUpdate=true;
    ring.visible=age<.96;
    ring.position.x=drop;
    ring.scale.setScalar(.045+.41*age);
    for(let i=0;i<foam.count;i++){
      const t=(i*.591+time*(3+i%4)/swimPeriod)%1;
      const x=(i%2?1:-1)*(1.15+.25*Math.sin(i*4)+.055*Math.sin(t*11+i));
      particle.position.set(x,.696+t*1.452,-.336-.15*Math.sin(i*1.5));
      particle.scale.setScalar(.006+(.012+.011*Math.cos(i))*Math.sin(t*Math.PI));
      particle.updateMatrix();foam.setMatrixAt(i,particle.matrix);
    }
    foam.instanceMatrix.needsUpdate=true;
    // Three has already traversed the scene when the frustum is known.
    tank.updateMatrixWorld(true);
  }
  paint();
  return {
    visible(camera,frustum){
      if(!frustum.intersectsBox(bounds))return false;
      if(dirty)paint();
      if(!active)return false;
      const {x,z}=camera.position;
      return frame.age<feedDuration||frame.light!==+frame.sunset||Math.hypot(x-fishWindow.x,z-fishWindow.z)<5;
    },
    advance(now){
      const wasActive=active;
      active=!frozen&&Number.isFinite(now);
      if(!active){
        last=null;
        if(!frozen&&wasActive){
          frame.light=+frame.sunset;
          if(frame.age<feedDuration)frame.age=feedDuration;
          paint();invalidate();
        }
        return;
      }
      const dt=last===null?0:Math.min(.12,Math.max(0,(now-last)/1000));
      last=now;
      if(!dt)return;
      frame.time=(frame.time+dt)%swimPeriod;
      frame.age=Math.min(feedDuration,frame.age+dt);
      frame.light=T.MathUtils.clamp(frame.light+(frame.sunset?dt:-dt)/.84,0,1);
      // Geometry updates can wait until a camera (including the reflection)
      // actually sees the glass. Only the bounded clock advances offscreen.
      dirty=true;
    },
    feed(x,reduced){
      if(reduced&&frame.age!==feedDuration&&Math.abs(frame.drop-x)<.06)frame.age=feedDuration;
      else {
        if(!reduced&&frame.age<feedDuration)return false;
        frame.drop=x;
        frame.age=reduced?2.82:0;
      }
      paint();invalidate();
      return true;
    },
    lamp(reduced){
      frame.sunset=!frame.sunset;
      if(reduced)frame.light=+frame.sunset;
      windowView(frame.light,frame.time);invalidate();
      return frame.sunset;
    },
    freeze(value){
      frozen=value;
      last=null;
      return {...frame};
    },
    restore(value){
      frame=fishFrame(value)??fresh();
      frozen=!!value;
      last=null;
      paint();invalidate();
    },
  };
}
