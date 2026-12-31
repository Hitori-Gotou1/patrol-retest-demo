import * as T from 'three';
import { moon, closedCoach, createMoonRide, railFrame, arrival } from './moonLayout.js';
import { buildLine } from './moonLine.js';
import { skyDome } from './moonSky.js';
import { starWhale } from './moonWhale.js';
import { carriage } from './moonCoach.js';
import { pier } from './moonPier.js';

export function buildRoom(scene,_onTrain,report){
  const sky=skyDome(scene),line=buildLine(scene),whale=starWhale(scene);
  const interior=carriage(scene),platform=pier(scene);
  const blue=new T.Color('#104382'),violet=new T.Color('#36295e');
  const sun=new T.DirectionalLight(0xffd7b2,2.1);
  sun.position.set(-4,7,3);
  const ambient=new T.HemisphereLight(0xa5d7ff,0x6d577c,1.87);
  scene.add(sun,ambient);
  scene.fog=new T.FogExp2(blue,.029);
  const rain={set(){},advance(){return false;},visible(){return false;}};
  let t=0,distance=0,prev=null,look=0,goal=0,last=0;
  const journey=createMoonRide(value=>{t=value;},report);
  journey.seek(0);
  return {
    rain,journey,
    get docked(){return t>=arrival;},
    canPick(id){return this.docked||!(id==='bell'||id==='post');},
    get footing(){return t>=arrival?moon:closedCoach;},
    update(value){goal=value;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now))look=goal;
      else if(look!==goal){
        look+=Math.sign(goal-look)*Math.min(Math.abs(goal-look),Math.max(0,now-last)/540);
        last=now;
      }
      const run=journey.running;
      journey.advance(now);
      if(prev!==t){
        const rail=railFrame(t);
        distance=rail.distance;
        scene.fog.color.lerpColors(blue,violet,rail.sky);
        scene.fog.density=.035-.019*rail.sky;
        sky.update(Math.min(t,arrival),rail.sky);
        line(distance,t);whale(t);platform(distance,t);
        prev=t;
      }
      interior(railFrame(t).open,look,t);
      return run||look!==goal;
    },
    dispose:sky.dispose
  };
}
