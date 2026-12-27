import { clamp } from './layout.js';
import { fishWindow } from './streetLayout.js';

const tau=Math.PI*2;
export const swimPeriod=24;
export const feedDuration=6;
const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
export const fishNames=['红白','琥珀','丹顶'];

// Transfer a hit to the water surface. Leave enough space at both ends
// for the fish to turn, including the paired tips of the large veil tail.
export function feedPoint({origin,direction}){
  const z=origin.z+direction.z*(fishWindow.x-origin.x)/direction.x;
  return clamp(z-fishWindow.z,-1.09,1.09);
}

// Only persist bounded scalars. Fish, bubbles and fin poses all use one
// periodic clock, so old shots need neither vertices nor wall-clock dates.
export function fishFrame(value){
  if(!value)return null;
  const {time,age,drop,light,sunset}=value;
  if(typeof sunset!=='boolean'||![time,age,drop,light].every(Number.isFinite)||
    time<0||time>=swimPeriod||age<0||age>feedDuration||
    Math.abs(drop)>1.09||light<0||light>1)return null;
  return {time,age,drop,light,sunset};
}

const lanes=[
  // centre, half width, height, starting phase, loops per period, size
  [0,.96,1.749,-.58,1,1],
  [.57,.49,1.34,2.68,2,.81],
  [-.69,.398,1.275,-.62,2,.655],
];
function cruise(id,time){
  const [centre,width,height,phase,speed]=lanes[id];
  const a=phase+time*tau/swimPeriod*speed;
  return {
    x:centre+width*Math.sin(a),y:height+.042*Math.sin(2*a),
    yaw:Math.atan2(-.29*Math.sin(a),Math.cos(a)),
    pitch:.113*Math.cos(2*a),
  };
}

// As the head turns towards the glass, ease the body forward too. This
// leaves space behind for the tail to clear the back panel and viaduct.
function depth(id,yaw){
  return (id===0?-.64:-.47)-.185*Math.sin(yaw)-.024*Math.cos(yaw);
}

export function fishPose(id,{time,age,drop}){
  const size=lanes[id][5];
  const phase=(3+id)*tau*time/6+id;
  if(age===feedDuration){
    const pose=cruise(id,time);
    return {...pose,z:depth(id,pose.yaw),size,phase};
  }
  const arrive=1.85+id*.42;
  const start=cruise(id,time-age);
  const end=cruise(id,time-age+feedDuration);
  const back=age>3.34;
  const away=back?end:start;
  const t=smooth(back?clamp((feedDuration-age)/2.66,0,1):clamp(age/arrive,0,1));
  const heading=Math.abs(drop)>.81?Math.sign(drop):drop>=start.x?1:-1;
  const pitch=heading*.31;
  const facing=heading===1?-.1:Math.PI+.1;
  const yaw=turn(away.yaw,facing,smooth(Math.min(1,back?t:t*2.5)));
  const target=drop-heading*.265*size;
  return {
    x:mix(away.x,target,t),
    y:mix(away.y,1.808-id*.334+.022*Math.sin(5*age),t),
    z:depth(id,yaw),yaw,
    pitch:mix(away.pitch,pitch,t),
    size,phase:phase+tau*smooth(age/feedDuration),
  };
}
