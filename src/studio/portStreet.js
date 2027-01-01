import * as T from 'three';
import { createKit } from './kit.js';
import { town } from './portTown.js';
import { shops } from './portShops.js';
import { quay } from './portQuay.js';
import { regatta } from './soarFleet.js';
import { celestialWhale } from './moonWhale.js';

export function buildDistrict(scene){
  const k=createKit(),windows=k.lit('#ffc25c');
  const air=regatta(scene);
  const display=shops(scene,windows);
  town(k,windows);
  const light=quay(k);
  k.bake(16);scene.add(k.fixed);
  const {body,tail,fins}=celestialWhale(scene);
  body.position.set(.36,3.36,19.416);
  body.rotation.set(-.092,-.263,.069,'YZX');
  tail.rotation.z=-.287;fins[0].rotation.x=-.38;fins[1].rotation.x=.34;
  const blue=new T.Color('#897689'),lemon=new T.Color('#ffdc88');
  return (dusk,id)=>{
    display(id);
    light(dusk);
    air(null,dusk);
    windows.color.lerpColors(blue,lemon,dusk);
  };
}
