import { move } from './layout.js';

// Coordinates follow the 1536 × 960 coastal illustration, not screen pixels.
export const blooms=['海风','绯樱','金柳','四重奏'];
export const centre=774;
export const peak=1.84;
export const end=4.45;

export function launchSite(x){
  return Number.isFinite(x)?Math.round(Math.min(1096,Math.max(512,x))):centre;
}

export function windowPoint(ray){
  if(ray.direction.z>=0)return centre;
  const t=(-2.73-ray.origin.z)/ray.direction.z;
  return launchSite(768+(ray.origin.x+t*ray.direction.x)*1536/2.89);
}

export function bayFrame(data){
  if(!Number.isInteger(data?.style)||!blooms[data.style])return null;
  return {style:data.style,x:launchSite(data.x),slow:data.style>0&&data.slow===true};
}

// Travel sideways before approaching the stool. Test the curve against the
// same collision volumes as walking, before showing any part of the move.
export function windowRoute({x,z},layout){
  const [,sx,sz]=layout.presets.window;
  const dx=sx-x,dz=sz-z;
  const distance=Math.hypot(dx,dz);
  const point=u=>({x:x+dx*(1-(1-u)**2),z:z+dz*u*u});
  const steps=Math.max(1,Math.ceil(distance/.042));
  const probe={x,z};
  for(let i=1;i<=steps;i++){
    const target=point(i/steps);
    move(probe,target.x-probe.x,target.z-probe.z,layout);
    if(Math.hypot(probe.x-target.x,probe.z-target.z)>.00001)return null;
  }
  return {point,duration:Math.min(1480,Math.max(785,465+distance*290))};
}
