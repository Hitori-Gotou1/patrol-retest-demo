import * as T from 'three';
import { coastSky, shower } from './coastSky.js';
import { buildTower } from './capeTower.js';
import { buildPier } from './capePier.js';
import { buildVessel } from './capeVessel.js';
import { createPilot, vessel, galleryY, towerX, towerZ } from './capeLayout.js';

export function buildRoom(scene,_onTrain,_onCoast,onBoat){
  const sky=coastSky(scene),rain=shower(scene,true);
  const beacon=buildTower(scene),lamp=buildPier(scene),boat=buildVessel(scene);
  const fill=new T.HemisphereLight(0xfff0f3,0xffbd84,1.73);
  const sun=new T.DirectionalLight(0xffd49e,2.09);
  sun.position.set(4.5,6.4,-3.1);
  const lantern=new T.PointLight(0xffb965,6.5,5.55,1.61);
  lantern.position.set(towerX,7.76,towerZ);
  scene.add(fill,sun,lantern);
  const dawn=new T.Color(0xffebec),moon=new T.Color(0x96c2ff);
  const sand=new T.Color(0xffae74),deep=new T.Color(0x725593);
  const gold=new T.Color(0xffd299),cool=new T.Color(0x949cff);
  let night=0,goal=0,last=0,position=0;
  const hull=new T.Box3(new T.Vector3(3.86,-1.72,-.18),new T.Vector3(6.18,2.5,5.73));
  const pilot=createPilot(at=>{
    position=at;
    beacon(at,night);lamp(at);boat(at);
  },onBoat);
  return {
    pilot,rain,
    get docked(){return position===1&&!pilot.running;},
    pickBoat(ray){return this.docked&&ray.intersectsBox(hull);},
    watchBoat(player){
      const {x,z}=vessel(position);
      const dx=x-player.x,dz=z-player.z;
      player.yaw=Math.atan2(-dx,-dz);
      player.pitch=Math.atan2(-galleryY-1.23,Math.hypot(dx,dz));
    },
    update(look){goal=look;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now))night=goal;
      if(night!==goal){
        night+=Math.sign(goal-night)*Math.min(Math.abs(goal-night),Math.max(0,now-last)/780);
        last=now;
      }
      sky.tint(night,rain.wet);
      fill.color.lerpColors(dawn,moon,night);
      fill.groundColor.lerpColors(sand,deep,night);
      fill.intensity=1.874-.39*night-.24*rain.wet;
      sun.color.lerpColors(gold,cool,night);
      sun.intensity=2.254-1.34*night-.52*rain.wet;
      lantern.intensity=1.5+3*night;
      const moving=pilot.running;
      if(!pilot.advance(now))beacon(position,night);
      return moving||night!==goal;
    },
    dispose:sky.dispose
  };
}
