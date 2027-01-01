import { coastSeconds } from './coastLayout.js';
import { crossingSeconds } from './trainRide.js';
import { pluck, rate } from './pluck.js';

const turn=2*Math.PI;
const bank=[];

// A side of the single is exactly four seconds. Reuse the same pick,
// echo and decay as the editor, with the rests at their original positions.
export function recordSide(pattern){
  const out=new Float32Array(4*rate);
  for(let i=0;i<8;i++){
    const key=pattern[i];
    if(!key)continue;
    bank[key]??=pluck([0,67,69,71,74,76][key]);
    out.set(bank[key],i*rate/2);
  }
  return out;
}

let wheelNoise;
export function streetCue(id){
  if(id==='coast')return wheelNoise??=coastCue();
  const glass={'glass-mill':941,'glass-clock':693,'glass-bloom':1169}[id];
  const train=id==='train';
  const out=new Float32Array(Math.round(rate*(train?crossingSeconds:glass?1.49:.86)));
  let low=0, rumble=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate, progress=i/out.length;
    const noise=Math.random()*2-1;
    low+=.17*(noise-low);
    rumble+=.08*(low-rumble);
    let sample;
    if(glass){
      // A clapper excites the rim and the upper inharmonic modes decay first.
      const a=turn*glass*t;
      sample=.093*Math.exp(-3.92*t)*(Math.sin(a)+.314*Math.sin(1.006*a))
        +.046*Math.exp(-7.67*t)*Math.sin(2.553*a)+.078*noise*Math.exp(-216*t);
    }else if(id==='shipBell'){
      // A single metal strike. The upper partials fade before the rim.
      sample=.094*Math.exp(-4.6*t)*(Math.sin(turn*684*t)+.41*Math.sin(turn*1012*t))
        +.071*Math.exp(-11.8*t)*Math.sin(turn*1729*t)+.14*noise*Math.exp(-156*t);
    }else if(id==='horn'){
      // A brief puff of air, with the pressure dropping as the valve shuts.
      const air=Math.min(1,t*12)*Math.min(1,(1-progress)*3.1);
      const phase=turn*(171*t-4*t*t+.009*Math.sin(turn*4*t));
      sample=air*(.155*Math.sin(phase)+.08*Math.sin(2.018*phase)+.21*rumble);
    }else if(train){
      const near=Math.sin(progress*Math.PI);
      // Two wheelsets cross each rail joint. The crossing bell is nearby.
      const offset=(10*(3-2*progress)*progress*progress)%1;
      const joint=Math.exp(-offset*31)+(offset<.19?0:Math.exp(-32*(offset-.19)));
      const bell=t%.72;
      sample=near*(1.26*rumble+low*joint*.66+.046*Math.sin(turn*89*t))+
        .096*Math.exp(-bell*6)*(Math.sin(turn*826*bell)+.53*Math.sin(turn*1216*bell));
    }else{
      const pop=Math.max(0,t-.24);
      sample=.15*Math.sin(turn*1160*t)*Math.exp(-18*t)+low*.74*Math.exp(-23*pop)*(pop>0?1:0)
        +.115*Math.sin(turn*(195-91*pop)*pop)*Math.exp(-11*pop)+
        (noise-low)*.075*Math.sin(Math.PI*progress);
    }
    out[i]=Math.max(-.56,Math.min(.56,sample))*Math.min(1,i/120,(out.length-i-1)/700);
  }
  return out;
}

export function playOnce(context,destination,pcm,progress=0){
  const buffer=context.createBuffer(1,pcm.length,rate);
  buffer.copyToChannel(pcm,0);
  const player=context.createBufferSource();
  player.buffer=buffer;
  player.connect(destination);
  player.onended=()=>player.disconnect();
  player.start(0,progress*buffer.duration);
  return player;
}

// One carriage heard from the inside. Two bogies hit the same rail joints
// as the car accelerates and coasts to a stop. No loop or separate mixer.
function coastCue(){
  const out=new Float32Array(rate*coastSeconds);
  let filtered=0,body=0;
  for(let i=1;i<out.length-1;i++){
    const t=i/out.length,seconds=t*coastSeconds;
    const u=Math.max(0,Math.min(1,(t-.045)/.91));
    const speed=4*u*(1-u);
    const joint=(180*u*u*(3-2*u))%10;
    const tap=Math.exp(-joint*4.5)+.87*Math.exp(-Math.abs(joint-2.65)*4.8);
    filtered+=.186*(Math.random()*2-1-filtered);
    body+=.045*(filtered-body);
    const doors=Math.min(seconds,coastSeconds-seconds);
    const air=Math.sin(Math.PI*Math.min(1,doors/.86));
    const click=Math.exp(-Math.abs(doors-.82)*40);
    out[i]=Math.max(-.58,Math.min(.58,
      speed*(body*1.52+filtered*(.21+tap*.98)) + filtered*(air*.24+click*.71)));
  }
  return out;
}
