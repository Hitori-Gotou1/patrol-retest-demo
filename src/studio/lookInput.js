// A plain mouse move must work even on a fresh deep link, before the browser
// has granted user activation. Pointer lock only extends travel past the edges.
export function createLookInput({canvas,listen,turn,changed}){
  let mode=matchMedia('(any-pointer: fine)').matches?'look':'touch';
  let anchor=null, paused=true, pending=false, wanted=false, retry=true;
  const locked=()=>document.pointerLockElement===canvas;
  const notify=()=>changed(mode,locked());
  function release(){
    wanted=false;
    anchor=null;
    if(locked())document.exitPointerLock();
  }
  function select(next){
    anchor=null;
    if(next!=='look')release();
    mode=next;
    notify();
  }
  function deny(){
    pending=wanted=false;
    // Do not ask for permission on every step after a refusal. Q allows
    // the user to try again, and plain pointer moves still work.
    retry=false;
    anchor=null;
  }
  function capture(){
    if(mode!=='look'||paused||pending||!retry||document.pointerLockElement||
       !canvas.requestPointerLock)return;
    pending=wanted=true;
    try {
      // Legacy implementations report failure solely via pointerlockerror.
      canvas.requestPointerLock()?.catch(deny);
    } catch { deny(); }
  }
  listen(document,'pointerlockerror',()=>{if(pending)deny();});
  listen(document,'pointerlockchange',()=>{
    anchor=null;
    pending=false;
    if(locked()){
      if(!wanted||paused||mode!=='look')release();
    }else if(wanted){
      // Escape or a browser-initiated release should expose a usable cursor.
      wanted=false;
      mode='cursor';
    }
    notify();
  });
  // Pointer lock guarantees mousemove with relative deltas, not pointermove
  // on all engines. Consume exactly one source for each mode.
  listen(document,'mousemove',e=>{
    if(locked()&&wanted&&!paused&&mode==='look')turn(e.movementX,e.movementY);
  });
  listen(canvas,'pointermove',e=>{
    if(paused||e.pointerType!=='mouse'||locked())return;
    if(mode==='touch')select('look');
    if(mode!=='look')return;
    const last=anchor;
    anchor={x:e.clientX,y:e.clientY};
    if(last)turn(e.clientX-last.x,e.clientY-last.y);
  });
  listen(canvas,'pointerleave',()=>{anchor=null;});
  listen(window,'blur',()=>{if(locked()||pending)select('cursor');else anchor=null;});
  notify();
  return {
    get desktop(){return mode!=='touch';},
    get pointing(){return mode==='cursor'&&!locked();},
    get locked(){return locked();},
    capture,
    touch(){if(mode!=='touch')select('touch');},
    cursor(){if(mode==='look')select('cursor');},
    toggle(){
      if(mode==='look')select('cursor');
      else{
        select('look');
        retry=true;
        canvas.focus({preventScroll:true});
        capture();
      }
    },
    reset(){anchor=null;},
    pause(value){
      paused=value;
      anchor=null;
      if(value)release();
    }
  };
}
