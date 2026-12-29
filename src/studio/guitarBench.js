import * as T from 'three';
import { print } from './prints.js';
import { cloth,sleeve } from './lacquer.js';
import { guitarModel,spacing } from './guitarModel.js';
import { parts,readSpec,saveSpec,validSpec } from './guitarSpec.js';

const pi=Math.PI;
function display(){
  const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,1,5000);
  const pivot=new T.Group();
  const key=new T.DirectionalLight('#fff7ed',1.9);
  key.position.set(3.5,6,6);
  const rim=new T.DirectionalLight('#ffdab9',1.66);
  rim.position.set(2,1,-2);
  const fill=new T.HemisphereLight('#fff9ff','#ffebf8',1.61);
  scene.add(pivot,key,fill,rim);
  lens.position.z=2190;
  const backdrop=print(1024,1024,(c,w,h)=>cloth(c,w,h,0));
  scene.background=backdrop;
  let paint=0;
  function draw(renderer,w,h,area,pose,color){
    if(paint!==color){
      paint=color;
      cloth(backdrop.image.getContext('2d'),1024,1024,paint);
      backdrop.needsUpdate=true;
    }
    const {width,height,x,y}=area;
    const ratio=Math.max(w,h);
    backdrop.repeat.set(w/ratio,h/ratio);
    backdrop.offset.set(.5-(x+width/2)/ratio,.5-(h-y-height/2)/ratio);
    const cx=x+width/2,cy=y+height/2;
    const units=pose.size;
    lens.left=-cx*units;lens.right=(w-cx)*units;
    lens.top=cy*units;lens.bottom=(cy-h)*units;
    lens.updateProjectionMatrix();
    pivot.rotation.set(pose.pitch,pose.yaw,pose.roll,'ZXY');
    pivot.children[0].position.y=-pose.centre;
    renderer.render(scene,lens);
  }
  return {pivot,draw,dispose(){backdrop.dispose();}};
}

function frame(view,{width:w,height:h}){
  if(view==='play')return {roll:-pi*.5,pitch:0,yaw:0,centre:268,size:spacing*6/h};
  if(view==='full'){
    const a=T.MathUtils.clamp(Math.atan2(w,h)+(w<h?-.06:.16),.18,1.52);
    const s=Math.sin(a),c=Math.cos(a);
    return {roll:-a,pitch:0,yaw:.11,centre:520,size:Math.max((1170*s+260*c)/w,(1170*c+260*s)/h)*1.055};
  }
  return {roll:w>h?-.91:-.43,pitch:-.08,yaw:-.16,centre:237,size:Math.max(508/w,544/h)};
}
const shortest=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

// One guitar travels between the rack and the bench. The rack and cable
// stay in the bedroom. Trying on a finish never mutates a saved photo.
export function buildBench(scene,[x,z,,,,angle]){
  const model=guitarModel(),mount=new T.Group();
  scene.add(mount);mount.position.set(x,0,z);mount.rotation.y=angle;
  let saved=readSpec(),current,stage;
  function decorate(id=saved){
    current=validSpec(id);model.set(current);
  }
  function rack(){
    mount.add(model.root);
    model.root.position.set(0,.098,.074);
    model.root.rotation.set(-.153,0,0);
    model.root.scale.setScalar(.001);
    decorate();
  }
  rack();
  function open(request,reduce){
    stage??=display();
    stage.pivot.add(model.root);
    model.root.position.set(0,0,0);model.root.rotation.set(0,0,0);model.root.scale.setScalar(1);
    let area,pose,tween,view='body';
    const notes=Array(6).fill(-Infinity);
    function fit(bounds){
      if(!bounds.width||!bounds.height)return;
      if(area&&['x','y','width','height'].every(key=>bounds[key]===area[key]))return;
      const preset=frame(view,bounds);
      const angle=tween?.to??pose;
      if(angle&&view!=='play')Object.assign(preset,{yaw:angle.yaw,pitch:angle.pitch});
      area=bounds;pose=preset;tween=null;request();
    }
    function glide(to,ms){
      const from={...pose};
      from.yaw=to.yaw-shortest(from.yaw,to.yaw);
      if(reduce){pose=to;tween=null;}
      else tween={from,to,start:performance.now(),ms};
      request();
    }
    function change(next){
      const to=frame(next,area);
      if(view!=='play'&&next!=='play'){
        const angle=tween?.to??pose;
        to.yaw=angle.yaw;to.pitch=angle.pitch;
      }
      view=next;
      glide(to,460);
    }
    function turn(dx,dy=0){
      if(view==='play'||!dx&&!dy)return;
      if(tween){
        // Interrupt a lens move at the requested framing, never half way
        // between a 60 mm pickup crop and a full-length portrait.
        pose={...tween.to,yaw:pose.yaw,pitch:pose.pitch};
      }
      tween=null;pose.yaw+=dx;
      pose.pitch=T.MathUtils.clamp(pose.pitch+dy,-.78,.78);
      request();
    }
    function pluck(index){
      if(tween){pose=tween.to;tween=null;}
      notes[index]=performance.now();
      request();
    }
    function tick(now,reduced){
      reduce=reduced;
      if(tween){
        const {from,to,start,ms}=tween;
        const t=reduce?1:T.MathUtils.smootherstep(now-start,0,ms);
        for(const key of Object.keys(to))pose[key]=T.MathUtils.lerp(from[key],to[key],t);
        if(t===1)tween=null;
      }
      let ringing=false;
      notes.forEach((start,i)=>{
        const time=Math.max(0,now-start);
        const active=time<510;
        const offset=active&&!reduce?Math.cos(time*.088)*Math.exp(-time/147)*4:0;
        model.wires[i](offset,active&&!reduce);
        if(active&&!reduce)ringing=true;
      });
      return !!tween||ringing;
    }
    return {
      fit,turn,change,tick,pluck,initial:saved,
      draw(renderer,w,h){if(area)stage.draw(renderer,w,h,area,pose,parts(current).paint);},
      set(id){decorate(id);request();},
      flip(){glide({...frame(view,area),yaw:Math.cos(pose.yaw)>0?pi:0,pitch:0},500);},
      front(){glide(frame(view,area),300);},
      resume(){notes.fill(-Infinity);},
      commit(){saved=current;return saveSpec(current);},
      close(){model.wires.forEach(reset=>reset(0,false));rack();},
      print(renderer){
        const bounds={x:0,y:0,width:1244,height:1418},detail=view==='body';
        const cover=frame(detail?'body':'full',bounds);
        if(detail){cover.centre+=32;cover.roll=-.59;cover.size*=1.08;}
        else{cover.centre=545;cover.size*=1.058;}
        if(view!=='play'){
          const angle=tween?.to??pose;
          cover.yaw=angle.yaw;cover.pitch=angle.pitch;
        }
        model.wires.forEach(reset=>reset(0,false));
        stage.draw(renderer,1244,1418,bounds,cover,parts(current).paint);
        return sleeve(renderer.domElement,current,detail);
      }
    };
  }
  return {open,decorate,get current(){return current;},dispose(){rack();stage?.dispose();model.dispose();}};
}
