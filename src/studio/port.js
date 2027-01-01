import * as T from 'three';
import { heavens } from './soarSky.js';
import { bandMask, curtain, players, clockZ, clockY, radius } from './portLayout.js';
import { orchestra } from './portBand.js';
import { buildDial } from './portDial.js';
import { buildScenery } from './portScenery.js';
import { buildDistrict } from './portStreet.js';

export function castPicker(){
  const aperture=new T.Plane(new T.Vector3(0,0,1),-clockZ);
  const hit=new T.Vector3();
  const targets=players.map(({id,x,y,z,s})=>({
    id,box:new T.Box3(new T.Vector3(x-.782*s,y-.32,z-.31),
      new T.Vector3(x+.782*s,y+s*(id==='guitar'?2.57:2.17),z+.63))
  }));
  return (ray,open)=>{
    if(!ray.intersectPlane(aperture,hit)||Math.hypot(hit.x,hit.y-clockY)>radius+.124)return '';
    if(!open)return 'dial';
    return targets.find(({box})=>ray.intersectsBox(box))?.id??'';
  };
}

export function buildRoom(scene){
  const sky=heavens(scene),street=buildDistrict(scene);
  const scenery=buildScenery(scene),stage=orchestra(scene),dial=buildDial(scene);
  const curtainTime=curtain(),pick=castPicker();
  const sun=new T.DirectionalLight(0xffefcd,2.12);
  sun.position.set(-4,7,4);
  const fill=new T.HemisphereLight(0xfff9f2,0xe0a5b2,1.82);
  const footlights=new T.PointLight(0xffecd5,29,7.8,1.4);
  footlights.position.set(0,4.46,-4.586);
  scene.add(sun,fill,footlights);
  const day=new T.Color('#addbff'),night=new T.Color('#564a87');
  scene.fog=new T.FogExp2(day,.0097);
  let goal=0,dusk=0,last=0,parts=0,picture=0,frozen=null;
  const rain={set(){},advance(){return false;},visible(){return false;}};
  const theatre={
    get revealed(){return curtainTime.value===1;},
    choose(id,instant=false,now=performance.now()){
      picture=id;
      scenery.choose(id,instant,now);
    },
    memory(){return {set:picture,band:frozen??parts};},
    restore(frame){
      theatre.choose(frame.set,true);
      frozen=frame.band;
    },
    expose(on){frozen=on?frozen??parts:null;},
    target(ray){return pick(ray,theatre.revealed);}
  };
  return {
    theatre,rain,
    update(look,open,playing){
      const now=performance.now();
      goal=look;
      parts=bandMask(playing);
      curtainTime.set(open,now);
      last=now;
    },
    animate(now){
      const t=curtainTime.advance(now);
      if(!Number.isFinite(now))dusk=goal;
      else if(goal!==dusk){
        dusk+=Math.sign(goal-dusk)*Math.min(Math.abs(goal-dusk),Math.max(0,now-last)/750);
        last=now;
      }
      sun.intensity=2.07-dusk*1.61;
      sun.color.setRGB(1-.598*dusk,.918-.302*dusk,.758+.242*dusk);
      fill.intensity=1.86-.975*dusk;
      fill.color.setRGB(1-.607*dusk,.974-.462*dusk,.878+.122*dusk);
      footlights.intensity=19+15*dusk;
      scene.fog.color.lerpColors(day,night,dusk);
      sky.set(dusk,0);
      street(dusk,picture);
      dial(t,dusk);
      const turning=scenery.animate(now,t);
      return curtainTime.moving||goal!==dusk||turning;
    },
    react(signal){stage(frozen===null?signal:null,curtainTime.value,frozen??parts);},
    dispose:sky.dispose
  };
}
