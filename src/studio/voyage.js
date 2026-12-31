import { buildWhale } from './voyageWhale.js';
import * as T from 'three';
import { coastSky, shower } from './coastSky.js';
import { buildDeck } from './voyageDeck.js';
import { buildHarbor } from './voyageHarbor.js';
import { createVoyage, course, moored } from './voyageLayout.js';

export function buildRoom(scene,_onTrain,onCoast){
  const sky=coastSky(scene,.51),rain=shower(scene,true,true);
  const whale=buildWhale(scene);
  const deck=buildDeck(scene), harbor=buildHarbor(scene);
  const fill=new T.HemisphereLight(0xffebe1,0xffb581,1.81);
  const sun=new T.DirectionalLight(0xffd297,2.37);
  sun.position.set(2.25,5,-4);
  const cabin=new T.PointLight(0xffbb74,4.21,5.43,1.54);
  cabin.position.set(-.74,2.08,2.07);
  scene.add(fill,sun,cabin);
  const dawn=new T.Color(0xffeee1),moon=new T.Color(0x96bbff);
  const gold=new T.Color(0xffb480),blue=new T.Color(0x745ab0);
  const clear=new T.Color(0xffd7ae),stars=new T.Color(0x859bff);
  let strike=null,state,night=0,goal=0,last=0;
  const journey=createVoyage(at=>{
    state=course(at);
    const {distance}=state;
    if(at<moored)state.show=-1;
    harbor(distance);sky.travel(distance);
  },onCoast);
  journey.seek(0);
  return {
    journey,rain,
    ringBell(reduced){strike=reduced?null:performance.now();},
    update(look){goal=look;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now))night=goal;
      if(night!==goal){
        night+=Math.sign(goal-night)*Math.min(Math.abs(goal-night),Math.max(0,now-last)/780);
        last=now;
      }
      sky.tint(night,rain.wet);
      fill.color.lerpColors(dawn,moon,night);
      fill.groundColor.lerpColors(gold,blue,night);
      fill.intensity=1.71-.43*night-.21*rain.wet;
      sun.color.lerpColors(clear,stars,night);
      sun.intensity=2.46-1.34*night-.5*rain.wet;
      cabin.intensity=4.48+3.1*night;
      const moving=journey.running;
      journey.advance(now);
      if(strike!==null&&(!Number.isFinite(now)||now-strike>=1680||state.show>=0))strike=null;
      deck(state.speed,state.distance,strike===null?Math.max(0,state.show):Math.max(0,now-strike)/9200);
      whale(state.show,state.speed,state.distance,night);
      return moving||night!==goal||strike!==null;
    },
    dispose:sky.dispose
  };
}
