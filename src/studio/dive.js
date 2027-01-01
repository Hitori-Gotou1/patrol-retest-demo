import * as T from 'three';
import { diveSea } from './diveSea.js';
import { createDive, depthAt, doors } from './diveLayout.js';
import { ocean } from './reefOcean.js';
import { cabin } from './diveCabin.js';
import { station } from './diveStation.js';

export function buildRoom(scene,_onTrain,report){
  const sea=ocean(scene);
  const outside=new T.Group();
  scene.add(outside);
  const dock=station(outside),life=diveSea(outside);
  outside.traverse(o=>{if(o.material)sea.glaze(o.material);});
  const deck=cabin(scene);
  const rain={set(){},advance(){return false;},visible(){return false;}};
  let at=0,painted=null,mode=0,goal=0,last=0;
  const journey=createDive(t=>{at=t;},report);
  journey.seek(0);
  return {
    rain,journey,
    get docked(){return at===doors&&!journey.running;},
    canPick(id){return id!=='trainDoor'||this.docked;},
    update(look){goal=look;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now))mode=goal;
      if(mode!==goal){
        mode+=Math.sign(goal-mode)*Math.min(Math.abs(goal-mode),Math.max(0,now-last)/610);
        last=now;
      }
      const moving=journey.running;
      journey.advance(now);
      if(at!==painted){
        // Looking around a held exposure must not re-pose both shoals.
        // A whole cycle from the first to the last signal also keeps
        // the sea continuous when the pilot starts the ascent.
        const d=(depthAt(at)-12)/108;
        outside.position.y=34*(d-1);
        const phase=at*2*Math.PI/.6;
        sea.update(phase,d*.91);
        life(phase,d);
        scene.fog.density=.024;
        dock(at);
        painted=at;
      }
      deck(at,mode);
      return moving||mode!==goal;
    },
    dispose:sea.dispose
  };
}
