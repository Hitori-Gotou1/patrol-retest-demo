import { rate,pluck } from './pluck.js';
import { tuning } from './guitarSpec.js';

// A private input instrument. Opting in never starts the room mixer or
// changes its selected tracks. A second strike damps only the same string.
export function tryStrings(){
  let audio,out;
  const voices=new Map(),bank=[];
  function close(){
    voices.clear();bank.length=0;
    if(!audio)return;
    out.disconnect();
    audio.close().catch(()=>{});
    audio=out=undefined;
  }
  function volume(value){
    if(out)out.gain.setTargetAtTime(value,audio.currentTime,.012);
  }
  async function open(value){
    close();
    const Audio=window.AudioContext||window.webkitAudioContext;
    let current;
    try{
      current=audio=new Audio();
      out=audio.createGain();
      out.gain.value=value;
      out.connect(audio.destination);
      await current.resume();
      if(audio!==current)return false;
      if(audio.state==='running')return true;
    }catch{ /* Audio disabled by the host. The visual instrument still works. */ }
    if(audio===current)close();
    return false;
  }
  function strike(i){
    if(!audio||audio.state!=='running'||!tuning[i])return;
    if(!bank[i]){
      const sample=pluck(tuning[i]);
      const buffer=audio.createBuffer(1,sample.length,rate);
      buffer.copyToChannel(sample,0);bank[i]=buffer;
    }
    const time=audio.currentTime,last=voices.get(i);
    if(last){
      last.gain.gain.setTargetAtTime(0,time,.004);
      last.source.stop(time+.02);
    }
    const source=audio.createBufferSource(),gain=audio.createGain();
    source.buffer=bank[i];source.connect(gain);gain.connect(out);
    source.onended=()=>{
      if(voices.get(i)?.source===source)voices.delete(i);
      source.disconnect();gain.disconnect();
    };
    voices.set(i,{source,gain});
    source.start();
  }
  return {open,close,volume,strike};
}
