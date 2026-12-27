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

export function streetCue(id){
  const train=id==='train';
  const out=new Float32Array(Math.round(rate*(train?crossingSeconds:.86)));
  let low=0, rumble=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate, progress=i/out.length;
    const noise=Math.random()*2-1;
    low+=.17*(noise-low);
    rumble+=.08*(low-rumble);
    let sample;
    if(train){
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
