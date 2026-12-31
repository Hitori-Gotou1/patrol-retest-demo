import { garden, shoals } from './reefGarden.js';
import { jellyfish } from './reefJelly.js';
import { fish } from './reefFish.js';
import { Vector3 } from 'three';
import { species, createTide } from './reefLayout.js';
import { ocean } from './reefOcean.js';
import { buildTunnel } from './reefTunnel.js';

export function buildRoom(scene,_onTrain,report){
  const sea=ocean(scene);
  buildTunnel(scene);
  const animals=fish(scene),drifters=jellyfish(scene);
  const grow=garden(scene),swim=shoals(scene);
  scene.traverse(o=>{if(o.material)sea.glaze(o.material);});
  // Weather stays on the ship. The station is below the surface.
  const rain={set(){},advance(){return false;},visible(){return false;}};
  let angle=0,night=0,goal=0,last=0;
  const targets={...animals,...drifters},screen=new Vector3();
  function sighting(camera){
    let closest=.71,match=null;
    for(const item of species){
      const centre=targets[item.id].position;
      screen.copy(centre).project(camera);
      if(screen.z< -1||screen.z>1)continue;
      const score=Math.hypot(screen.x,screen.y);
      if(score<closest){
        closest=score;
        match={id:item.id,x:(screen.x+1)/2,y:(1-screen.y)/2};
      }
    }
    return match;
  }
  const journey=createTide(at=>{angle=(at%1)*2*Math.PI;},report);
  journey.seek(0);
  let previous=-1;
  return {
    rain,journey,sighting,
    update(look){goal=look;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now))night=goal;
      if(night!==goal){
        night+=Math.sign(goal-night)*Math.min(Math.abs(goal-night),Math.max(0,now-last)/920);
        last=now;
      }
      const moving=journey.running;
      journey.advance(now);
      if(previous!==angle){
        animals.swim(angle);
        grow(angle);swim(angle);
        previous=angle;
      }
      drifters.swim(angle,night);
      sea.update(angle,night);
      return moving||night!==goal;
    },
    dispose:sea.dispose
  };
}
