import { validRiff } from './tapes.js';
import { clamp } from './layout.js';

export const views={full:'全园',ride:'摩天轮',horses:'旋转木马'};
export const pitches=['休','G','A','B','D','E'];
export const lap=11200;
const range={full:[.95,-.18,.61],ride:[1.12,-.42,.59],horses:[1.17,-.19,.52]};
export function parkFrame(value){
  if(!value||typeof value.view!=='string'||!Object.hasOwn(views,value.view)||!validRiff(value.notes))return null;
  const {view,seat,night,phase,yaw,pitch,zoom}=value;
  const [side,low,high]=range[view];
  if(![phase,yaw,pitch,zoom].every(Number.isFinite)||!Number.isInteger(seat)||seat<0||seat>7||
    typeof night!=='boolean'||phase<0||phase>=1||Math.abs(yaw)>side||pitch<low||pitch>high||
    zoom<1||zoom>2)return null;
  return {notes:value.notes.slice(),view,seat,phase,night,yaw,pitch,zoom};
}

export function parkStart(notes){
  return {view:'full',seat:4,night:true,phase:0,yaw:0,pitch:0,zoom:1,notes:notes.slice()};
}

// Local ride time is independent of the audio clock. A pause (including a
// background tab) never skips part of the ride or advances a stored picture.
export function startRide(frame,recalled,reduced,notify){
  const state=parkFrame(frame);
  let remaining=0,paused=false,closing=false,then=performance.now();
  let rise=reduced||recalled?1:0,night=+state.night;
  const changed=()=>notify({...state,running:remaining>0&&!paused,paused,reduced,closing});
  changed();
  function advance(now,reduce){
    const dt=Math.max(0,now-then);
    then=Math.max(then,now);
    if(reduced!==reduce){
      reduced=reduce;
      if(reduced){remaining=0;paused=false;}
      changed();
    }
    rise=reduced?+!closing:clamp(rise+dt/(closing?-560:1050),0,1);
    const delta=+state.night-night;
    night=reduced?+state.night:night+clamp(delta,-dt/620,dt/620);
    if(remaining>0&&!paused){
      const step=Math.min(remaining,dt);
      state.phase=(state.phase+step/lap)%1;
      remaining-=step;
      if(!remaining){
        state.phase=Math.round(state.phase*1e9)/1e9%1;
        changed();
      }
    }
    return (remaining>0&&!paused)||night!==+state.night||rise!==+!closing;
  }
  function pan(dx,dy){
    const [side,low,high]=range[state.view];
    const sign=state.view==='ride'?1:-1;
    state.yaw=clamp(state.yaw-dx/state.zoom,-side,side);
    state.pitch=clamp(state.pitch+dy*sign/state.zoom,low,high);
  }
  function command(key){
    if(closing)return;
    advance(performance.now(),reduced);
    if(key==='run'){
      if(reduced)state.phase=(state.phase+.125)%1;
      else if(remaining)paused=!paused;
      else remaining=lap;
    }else if(key==='light')state.night=!state.night;
    else if(key==='close'){
      closing=true;
      remaining=0;
      Object.assign(state,{view:'full',yaw:0,pitch:0,zoom:1});
    }else if(Number.isInteger(key)&&key>=0&&key<8){
      state.seat=key;
      state.view='ride';
      Object.assign(state,{yaw:0,pitch:0,zoom:1});
    }else if(Object.hasOwn(views,key)){
      state.view=key;
      Object.assign(state,{yaw:0,pitch:0,zoom:1});
    }
    changed();
  }
  function freeze(){
    paused=remaining>0;
    rise=1;night=+state.night;
    changed();
    return parkFrame(state);
  }
  return {state,advance,pan,command,freeze,
    get rise(){return rise;},get night(){return night;},get closed(){return closing&&rise===0;},
    get closing(){return closing;},
    zoom(value){state.zoom=clamp(value,1,2);},
    resume(){then=performance.now();}
  };
}
