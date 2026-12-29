import * as T from 'three';
import { print } from './prints.js';
import { buildMachine,modelKit } from './craneModel.js';
import { spot,clawPose,playCatcher,readShelf,writeShelf } from './catcher.js';
import { theatre,plushCard } from './catcherArt.js';

const pi=Math.PI;
const centre={x:2.078,y:.593,z:2.427};

function dais(){
  const {mesh,fixed,orb,glow,star,panel,up,bulb,neon,finish,rod}=modelKit();
  const halo=glow('#ff9e5f',.7);
  const gold='#ffae36',wine='#9a2350',pink='#f14d78';
  for(const [y,r,h,m] of [[-37,169,13,gold],[-22,164,24,wine],[-12,163,6,bulb],[-6,160,7,pink],[-2,141,4,'#ffbdab']]){
    mesh(fixed,new T.CylinderGeometry(r,r,h,64),m,0,y,0);
  }
  for(let i=0;i<36;i++){
    const a=i*pi/18;
    orb(164*Math.sin(a),-23,164*Math.cos(a),4,i%2?neon:bulb);
  }
  const shadow=glow('#3a1030',.73);shadow.blending=T.NormalBlending;
  panel(0,.32,0,237,186,shadow,0,up);
  for(const r of [169,179,194]){
    mesh(fixed,new T.TorusGeometry(r,r===179?11:3,8,88),r===179?wine:gold,0,95,-119);
  }
  for(let i=0;i<36;i++){
    const a=i*pi/18,x=179*Math.sin(a),y=95+179*Math.cos(a);
    orb(x,y,-108,6,bulb);
    panel(x,y,-101,52,52,halo);
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(141+45*(i%2)),y=60+42*i;
      rod(x,(y+378)/2,-175,1,378-y,gold);
      star(x,y,-175,i%2?17:9,i%2?bulb:neon);
    }
    for(let k=0;k<3;k++){
      const x=s*(258+49*k),y=105+(k%2)*66;
      const balloon=orb(x,y,-90,38,[pink,gold,'#58dcca'][k]);
      balloon.scale.y=1.25;balloon.rotation.z=-.235*s;
      orb(x-14,y+21,-64,6,bulb);
      rod(x-s*9,(y-200)/2,-90,.9,y+152,bulb);
    }
  }
  return finish();
}

// One small contact sheet for all six controls, made with the same meshes.
// Render it only once, before entering the machine for the first time.
function portraits(machine,renderer){
  const set=new T.Scene();
  set.background=new T.Color('#351930');
  const camera=new T.OrthographicCamera(-720,720,120,-120,1,660);
  camera.position.z=420;
  const light=new T.DirectionalLight('#fff3dd',2.25);
  light.position.set(-3,4,6);
  set.add(light,new T.HemisphereLight('#fffbff','#ffdbf2',1.99));
  machine.dolls.forEach((d,i)=>{
    const face=d.clone();
    face.position.set(240*(i-2.5),i===3?-89:-113,0);
    set.add(face);
  });
  renderer.setDrawingBufferSize(720,120,1);
  renderer.render(set,camera);
  return renderer.domElement.toDataURL('image/png');
}

function proscenium(){
  const {rounded,orb,rod,star,finish,bulb,neon,glow,panel}=modelKit();
  rounded(0,-34,0,1156,77,694,'#67293f',33);
  rounded(0,-14,0,1166,38,702,'#ffba56',14);
  rounded(0,-9,0,1169,16,704,bulb,7);
  const halo=glow('#ffb042',.6);
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side*(680+144*i),y=950-410*Math.sin(i*1.28+.68);
    rod(x,y+960,-288,2.35,1920,'#eda354');
    orb(x,y+87,-288,14,bulb);
    star(x,y,-288,i%2?40:59,i%2?neon:bulb);
    panel(x,y,-257,415,415,halo);
  }
  return finish();
}

function makeStage(machine){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(32,1,1,9000);
  const light=new T.HemisphereLight('#fff5fe','#ffd3de',1.62);
  const key=new T.DirectionalLight('#fff5e5',1.97),rim=new T.DirectionalLight('#ffbcec',2.25);
  key.position.set(-5,9,8);rim.position.set(4,6,-7);
  scene.background=print(1536,1240,theatre);
  const podium=dais(),wings=proscenium();
  scene.add(wings);
  const display=new T.Group();
  const models=machine.dolls.map(d=>d.clone());
  for(const model of models)model.position.set(0,0,0);
  display.add(...models);
  scene.add(display,podium,light,key,rim);
  const aim=new T.Vector3();
  function render(renderer,w,h,frame,area){
    const {view,side,selected,angle,rise}=frame;
    const show=view==='prize';
    wings.visible=machine.root.visible=!show;
    display.visible=podium.visible=show;
    const box=area||{x:0,y:0,width:w,height:h};
    let distance,span;
    if(show){
      models.forEach((d,i)=>{d.visible=i===selected;});
      display.rotation.y=angle;
      display.position.y=(1-rise)*28;
      display.scale.setScalar(.9+.1*rise);
      distance=766;
      camera.position.set(0,238,distance);
      aim.set(0,101,0);
      span=Math.max((area?414:374)*h/box.height,380*h/box.width);
    }else{
      machine.pose(frame);
      distance=3450;
      const a=side*.252;
      camera.position.set(distance*Math.sin(a),952+side*785,distance*Math.cos(a));
      aim.set(0,576,0);
      span=Math.max((1493+side*142)*h/box.height,(1212+side*152)*h/box.width);
    }
    camera.fov=2*Math.atan(span/(distance*2))*180/pi;
    camera.setViewOffset(w,h,(w-box.width)/2-box.x,(h-box.height)/2-box.y,w,h);
    camera.lookAt(aim);
    const bg=scene.background,ratio=w/h/(bg.image.width/bg.image.height);
    bg.repeat.set(Math.min(1,ratio),Math.min(1,1/ratio));
    bg.offset.set((1-bg.repeat.x)/2,(1-bg.repeat.y)/2);
    renderer.render(scene,camera);
  }
  // Resolve a press against the visible toy first. Extend its hit area near
  // the edges in screen space, without selecting a row behind its neighbour.
  function pick(x,y,w,h){
    const ray=new T.Raycaster();
    ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera);
    const hit=ray.intersectObjects(machine.dolls,false)[0];
    if(hit)return machine.dolls.indexOf(hit.object);
    const v=new T.Vector3();
    let best=-1,score=Infinity;
    for(let i=0;i<6;i++){
      const p=spot(i);
      v.set(p.x,p.y+109,p.z).project(camera);
      const dx=x-(1+v.x)*w/2,dy=y-(1-v.y)*h/2;
      const r=Math.max(24,142*camera.projectionMatrix.elements[5]*h/(2*camera.position.z));
      const d=Math.hypot(dx,dy);
      if(d<=r&&d<score){score=d;best=i;}
    }
    return best;
  }
  return {scene,render,pick};
}

export function buildCrane(room,kit){
  const machine=buildMachine();
  const stand=new T.Group();
  stand.scale.setScalar(.001);
  stand.rotation.y=pi;
  stand.position.set(centre.x,centre.y,centre.z);
  room.add(stand);
  const bedside=new T.Group();
  bedside.position.set(-1.921,.611,-1.175);
  bedside.rotation.set(-.113,1.028,.028);
  bedside.scale.setScalar(.00184);
  room.add(bedside);
  const shadow=kit.glow('#52202c',.68);shadow.blending=T.NormalBlending;
  const shadowPlane=kit.panel(-1.921,.619,-1.175,.48,.4,shadow,0,kit.up,room);
  const copies=machine.dolls.map(d=>d.clone());
  bedside.add(...copies);
  const shelf=readShelf();
  let placed;
  function decorate(value=shelf.bed){
    placed=value;
    shadowPlane.visible=value!==-1;
    copies.forEach((o,i)=>{o.visible=i===value;});
  }
  const idle={view:'room',selected:4,pose:clawPose(4,0)};
  function home(){
    stand.add(machine.root);
    machine.root.visible=true;
    machine.pose(idle);
    decorate();
  }
  home();
  let stage,icons;
  function open(request,reduced,renderer){
    icons??=portraits(machine,renderer);
    stage??=makeStage(machine);
    stage.scene.add(machine.root);
    let area;
    const session=playCatcher(shelf,state=>{
      decorate();
      return writeShelf(state);
    },request,reduced);
    return Object.assign(session,{
      icons,close:home,
      fit(bounds){area=bounds;request();},
      aim(x,y,w,h){session.choose(stage.pick(x,y,w,h));},
      draw(renderer,w,h){stage.render(renderer,w,h,session.frame(),area);},
      print(renderer){
        const pose=session.frame();
        stage.render(renderer,1200,1200,{...pose,rise:1});
        return plushCard(renderer.domElement,pose.selected);
      }
    });
  }
  return {open,decorate,get placed(){return placed;},dispose(release){
    if(!stage)return;
    home();
    stage.scene.background.dispose();
    release(stage.scene);
  }};
}
