// Fractions of the same 6.2 s crossing as the existing street sound effect.
export const crossingSeconds=6.2;
export const trainFrames=[
  {at:.28,label:'车头'},
  {at:.50,label:'暖窗'},
  {at:.72,label:'尾灯'}
];

export function trainPosition(value){
  return Number.isFinite(value)&&value>=0&&value<=1?value:0;
}

// One clock drives the train, lamps, reflection and viewfinder. Remember the
// last rendered position so a tap freezes the frame the photographer saw.
export function createTrainRide(paint){
  const duration=crossingSeconds*1000;
  let start=null, position=0;
  function seek(value){
    start=null;
    position=trainPosition(value);
    paint(position,false,true);
  }
  function depart(reduced){
    const now=performance.now();
    if(start!==null&&now-start<duration)return false;
    if(start!==null||position===1)position=0;
    if(reduced){
      seek(trainFrames.find(frame=>frame.at>position)?.at??0);
    }else{
      start=now-position*duration;
      paint(position,true,true);
    }
    return true;
  }
  function advance(now){
    if(start===null)return;
    if(!Number.isFinite(now))return seek(position);
    position=Math.min(1,Math.max(position,(now-start)/duration));
    if(position===1)start=null;
    // The wet road caches its own visible frames while moving.
    paint(position,start!==null,false);
  }
  return {depart,advance,seek,get running(){return start!==null;}};
}
