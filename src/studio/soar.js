import * as T from 'three';
import { celestialWhale } from './moonWhale.js';
import { createFlight, nearBell, islands } from './soarLayout.js';
import { heavens } from './soarSky.js';
import { buildHavens } from './soarIsles.js';
import { regatta } from './soarFleet.js';
import { glassBell } from './soarBell.js';

const {PI,sin,cos}=Math;
const range=T.MathUtils.smoothstep;
function ridingWhale(scene){
  const {body,tail,fins}=celestialWhale(scene);
  const frame=new T.Group();
  frame.add(body);scene.add(frame);
  return (player,camera)=>{
    const {x,z,yaw,pitch,beat,alt,front}=player;
    const rise=Math.min(1.03,Math.max(-1.18,pitch));
    frame.visible=!front;
    frame.position.set(x,alt,z);
    frame.rotation.set(rise-.068,yaw,0,'YXZ');
    body.rotation.set(.027*cos(beat),PI/2-.551+.084*sin(beat),.068+.052*cos(beat),'YZX');
    body.position.y=.175*sin(beat);
    tail.rotation.z=.326*sin(beat-.96)-.152;
    for(const [i,fin] of fins.entries())fin.rotation.x=(i?1:-1)*(.224+.421*sin(beat+.33));
    camera.rotation.copy(frame.rotation);
    if(front)camera.position.set(x,alt+2.55,z);
    else{
      const distance=15.6+Math.max(0,1-camera.aspect)*1.52;
      camera.position.set(0,2.991,distance).applyQuaternion(camera.quaternion).add(frame.position);
    }
  };
}

export function buildRoom(scene){
  const sky=heavens(scene),isles=buildHavens(scene),air=regatta(scene),follow=ridingWhale(scene);
  const bells=islands.map(b=>glassBell(scene,b));
  const sunshine=new T.DirectionalLight('#fff1c8',2.13);
  sunshine.position.set(-7,14,6);
  const fill=new T.HemisphereLight('#fffbea','#f2a7bb',1.77);
  const blue=new T.Color('#b0dcff'),plum=new T.Color('#524879');
  scene.fog=new T.FogExp2(blue,.00463);
  scene.add(sunshine,fill);
  const flight=createFlight();
  const rain={set(){},advance(){return false;},visible(){return false;}};
  const center=new T.Vector3();
  let dusk=0,goal=0,last=0,struck='',start=0,pulse=1;
  let state=null,finale=false,again=false;
  flight.pose=(camera,p)=>{
    follow(p,camera);
    if(state&&state.rings===p.rings&&state.beat===p.beat&&state.dusk===dusk&&state.pulse===pulse)return;
    const all=p.rings===7;
    sky.set(dusk,all?(finale?range(pulse,.085,.84):1):0);
    isles(p,dusk,struck,pulse,again);
    air(p,dusk);
    bells.forEach((set,i)=>set(!!(p.rings&islands[i].bit),struck===islands[i].id?pulse:1,dusk));
    state={rings:p.rings,beat:p.beat,dusk,pulse};
  };
  flight.strike=(p,now,reduced)=>{
    const item=nearBell(p);
    if(!item||flight.destination)return;
    struck=item.id;
    state=null;
    again=!!(p.rings&item.bit);
    finale=p.rings!==7&&(p.rings|item.bit)===7;
    p.rings|=item.bit;
    start=now;
    pulse=reduced?1:0;
    return item;
  };
  flight.pick=(ray,p)=>{
    const bell=nearBell(p);
    if(!bell||flight.destination)return '';
    center.set(bell.x,bell.y-.76,bell.z);
    return ray.distanceSqToPoint(center)<30?'chime':'';
  };
  return {
    rain,flight,
    update(value){goal=value;last=performance.now();},
    animate(now){
      if(!Number.isFinite(now)){pulse=1;dusk=goal;}
      if(pulse<1)pulse=T.MathUtils.clamp((now-start)/2350,0,1);
      if(dusk!==goal){
        dusk+=Math.sign(goal-dusk)*Math.min(Math.abs(goal-dusk),Math.max(0,now-last)/820);
        last=now;
      }
      sunshine.intensity=2.13-dusk*1.79;
      fill.intensity=1.77-dusk*.72;
      fill.color.setRGB(1-dusk*.668,.963-dusk*.485,.83+dusk*.17);
      scene.fog.color.lerpColors(blue,plum,dusk);
      return pulse<1||dusk!==goal;
    },
    dispose:sky.dispose
  };
}
