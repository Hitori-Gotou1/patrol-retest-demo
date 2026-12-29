import * as T from 'three';
import { reducedMotion } from '../room/preferences.js';
import { buildRecordDesk, buildDeskLamp } from './recordDesk.js';
import { buildStarLamp } from './starLamp.js';
import { buildNook } from './nook.js';
import { buildBench } from './guitarBench.js';
import { buildCrane } from './crane.js';
import { buildBed } from './bed.js';
import { buildTable } from './practiceTable.js';
import { buildParkLens } from './parkLens.js';
import { buildInstruments } from './instruments.js';
import { createKit } from './kit.js';
import { home } from './homeLayout.js';
import { validRiff } from './tapes.js';
import { buildWall } from './photoWall.js';
import { wetWindow } from './windowRain.js';
import { seaWindow } from './seaWindow.js';
import { horizon } from './horizon.js';
import { print } from './prints.js';
import { boards, carpet, decorate } from './homeDecor.js';

export function buildRoom(scene){
  const kit=createKit();
  const {fixed, lit, mesh, panel, box, rod, cable, up, turn, glow, shadow}=kit;
  const ink='#3d293d', shell='#ffe4c7', cream='#fff0d7', wood='#c78162', pink='#ef829d';
  const bulb=lit('#fff1b3'), halo=glow('#ffa959',.74);
  const wall=new T.MeshLambertMaterial({map:print(1024,512,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,'#b57468'],[.1,'#f6ccaf'],[.54,'#ffe4cc'],[.95,'#d89e93'],[1,'#ac7269']])g.addColorStop(at,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#e9a7a13d';
    for(let i=0;i<w;i+=28)c.fillRect(i,0,9,h);
  })});
  panel(0,0,0,5.8,5.6,new T.MeshLambertMaterial({map:print(1536,1536,boards)}),0,up);
  const ceiling=new T.MeshLambertMaterial({color:'#ffe7d7'});
  panel(0,3.1,0,5.8,5.6,ceiling,0,turn);
  for(let k=-4;k<=4;k++)box(0,3.09,k*.6,5.8,.014,.017,'#c99c87');
  // A pleated shade with a scalloped hem, brass trim and bead chain.
  const lightZ=-.18;
  const shade=new T.CylinderGeometry(.168,.405,.253,72,1,true);
  const verts=shade.attributes.position;
  for(let i=0;i<verts.count;i++){
    const factor=i%73%2?.941:1;
    verts.setXYZ(i,verts.getX(i)*factor,verts.getY(i)*factor,verts.getZ(i)*factor);
  }
  shade.computeVertexNormals();
  mesh(fixed,shade,new T.MeshLambertMaterial({color:'#ffba99',emissive:'#b65c4a',
    side:T.DoubleSide,flatShading:true}),0,2.755,lightZ);
  rod(0,2.989,lightZ,.026,.253,wood);
  rod(0,2.884,lightZ,.173,.026,wood);
  const overhead=lit('#fff4d3');
  rod(0,2.643,lightZ,.388,.018,overhead);
  mesh(fixed,new T.TorusGeometry(.39,.011,6,54),lit('#fbad78'),0,2.634,lightZ).rotation.x=turn;
  rod(.149,2.478,lightZ,.006,.29,wood);
  for(const [i,m] of [pink,'#67c3cd','#ffcd63'].entries()){
    box(.149,2.354-.038*i,lightZ,.032,.031,.032,m,.35*i).rotation.z=.31*i;
  }
  panel(0,2.641,lightZ,1.88,1.88,glow('#ffc787',.28),0,turn);
  const rug=new T.MeshLambertMaterial({map:print(1024,1024,carpet),alphaTest:.5});
  panel(-.72,.009,.58,2.62,2.46,rug,0,up);
  for(const side of [-1,1]){
    panel(side*2.9,1.55,0,5.6,3.1,wall,-side*turn);
    panel(0,1.55,side*2.8,5.8,3.1,wall,side===1?Math.PI:0);
    for(const y of [.066,3.045]){
      box(side*2.865,y,0,.07,.129,5.6,wood);
      box(0,y,side*2.765,5.8,.129,.07,wood);
    }
    for(const x of [-2.84,2.84])box(x,1.55,side*2.734,.12,3.1,.123,wood);
  }
  // The two daily views share the exact horizon, power lines and window frame.
  const skies=[false,true].map(night=>new T.MeshBasicMaterial({
    map:print(1536,960,(c,w,h)=>horizon(c,w,h,night)), transparent:night,depthWrite:!night
  }));
  skies[1].opacity=0;
  skies.forEach((mat,i)=>panel(0,1.79,-2.737+i*.008,2.89,1.75,mat));
  const rain=wetWindow(scene,kit,[0,1.79,-2.716,2.89,1.75,0],(c,w,h)=>horizon(c,w,h,true,true));
  const bay=seaWindow(kit,scene);
  box(0,2.78,-2.473,3.76,.063,.069,wood);
  for(const side of [-1,1]){
    // Drawn-back curtains: model the folds and tie rather than a flat decal.
    const drape=new T.PlaneGeometry(1,1,52,26);
    const pos=drape.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const v=.5-pos.getY(i),u=pos.getX(i)+.5;
      const fold=Math.cos(u*31), pinch=Math.pow(Math.abs(v-.59)*1.75,.76);
      const width=.19+.62*pinch;
      pos.setXYZ(i,side*(1.487+(u-.5)*width-.18*pinch),2.78-v*2.33+fold*.018*v,
        -2.411+(.028+.038*pinch)*fold-Math.sin(v*10.5)*.045);
    }
    drape.computeVertexNormals();
    const fabric=new T.MeshLambertMaterial({color:'#ff93ac',side:T.DoubleSide});
    mesh(fixed,drape,fabric,0,0,0);
    rod(side*1.487,1.405,-2.414,.148,.086,'#ffca6e');
    for(let k=0;k<6;k++)mesh(fixed,new T.TorusGeometry(.05,.009,6,10),wood,
      side*(.943+k*.149),2.784,-2.469).rotation.y=turn;
  }
  // Festoon lights arc from post to post.
  function strand(x0,x1,y,z,dip,n){
    const arc=[];
    for(let i=0;i<=n;i++){
      const t=i/n, x=T.MathUtils.lerp(x0,x1,t), h=y-4*t*(1-t)*dip;
      arc.push([x,h,z]);
      rod(x,h-.026,z,.013,.05,ink);
      mesh(fixed,new T.SphereGeometry(.027,8,6),bulb,x,h-.064,z);
      panel(x,h-.057,z+.032,.28,.28,halo);
    }
    cable(arc,.006,ink);
  }
  for(const side of [-1,1])strand(0,2.8*side,2.945,-2.302,.357,13);

  // These three drawings survive geometry batching. An edit changes the
  // pixels in the existing maps, without rebuilding the room or its meshes.
  let notes=Array(8).fill(0);
  const scores=[];
  function score(w,h,draw){
    const paint=c=>{ c.save(); draw(c,w,h,notes); c.restore(); };
    const map=print(w,h,paint);
    scores.push(()=>{paint(map.image.getContext('2d'));map.needsUpdate=true;});
    return map;
  }
  function setNotes(next){
    if(!validRiff(next)||notes.every((n,i)=>n===next[i]))return;
    notes=next.slice();
    scores.forEach(draw=>draw());
  }
  const {group:desk}=buildRecordDesk(score);
  const bed=buildBed(),{guitar}=buildInstruments(true);
  for(const [id,obj] of Object.entries({couch:bed,recorder:desk,guitar})){
    const [x,z,w,d,,angle=0]=home.items[id];
    obj.position.set(x,0,z);obj.rotation.y=angle;fixed.add(obj);
    shadow(x,.013,z,w*1.68,d*1.61);
  }
  const active=new T.MeshBasicMaterial({color:'#ffbdd9'});
  const ring=mesh(scene,new T.RingGeometry(.31,.329,42),active,1.15,.02,-1.83);
  ring.rotation.x=up;
  const stool=mesh(fixed,new T.SphereGeometry(1,24,10),pink,-.35,.476,-1.48);
  stool.scale.set(.278,.069,.278);
  for(const dx of [-.143,.143])for(const dz of [-.135,.135])
    rod(-.35+dx,.215,-1.48+dz,.024,.435,wood);
  shadow(-.35,.012,-1.48,.92,.86);
  const deskLamp=buildDeskLamp(kit);
  // A right-angle plug sits just outside the lower bout. Keep the lead
  // clear of the volume pots, even from the low end of the window.
  const jack=rod(1.327,.194,-1.715,.013,.064,'#291d30');
  jack.rotation.set(0,-.3,1.93,'YXZ');
  const collar=rod(1.309,.201,-1.721,.015,.025,'#fec879');
  collar.rotation.copy(jack.rotation);
  cable([[1.35,.184,-1.707],[1.398,.143,-1.674],[1.37,.036,-1.51],[1.03,.02,-1.314],
    [.745,.023,-1.41],[.84,.02,-1.884],[.64,.3,-2.19]],.012,ink);

  const closetDoor=buildNook(kit,scene);
  const closetWood='#a86050';
  shadow(2.21,.015,-.32,1.95,3.52);

  // The way to the live house is marked by the same star as the marquee.
  box(.45,1.118,2.735,1.172,2.234,.12,closetWood);
  box(.45,1.064,2.653,1.023,2.104,.083,'#eab07d');
  for(const y of [.521,1.57])box(.45,y,2.604,.787,.845,.028,'#da9069');
  rod(.827,.981,2.555,.067,.134,ink).rotation.x=turn;
  box(.45,1.643,2.555,.801,.268,.059,ink);
  panel(.45,1.643,2.515,.781,.256,new T.MeshBasicMaterial({map:print(576,190,c=>{
    c.fillStyle='#4c2343';c.fillRect(0,0,576,190);
    c.fillStyle='#ffcf75';c.textAlign='center';c.font='italic bold 86px sans-serif';c.fillText('STARRY ★',288,125);
  })}),Math.PI);
  decorate(kit);
  const crane=buildCrane(scene,kit);
  const bench=buildBench(scene,home.items.guitar);
  const table=buildTable(score);
  scene.add(table);
  const wallPhotos=buildWall(scene,kit);

  // Soften the window frame's shadow as it crosses the rug. The mask
  // lives on the floor, so furniture still occludes it from any angle.
  const rayMask=print(384,512,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#ffffff00');
    gradient.addColorStop(.19,'white');
    gradient.addColorStop(.65,'#ffffffad');
    gradient.addColorStop(1,'#ffffff00');
    c.fillStyle=gradient;
    c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-in';
    const edge=c.createLinearGradient(0,0,w,0);
    for(const [pos,a] of [[0,0],[.06,.72],[.17,1],[.47,1],[.5,.13],[.53,1],[.85,1],[.97,.55],[1,0]])
      edge.addColorStop(pos,'rgba(255,255,255,'+a+')');
    c.fillStyle=edge;
    c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-out';
    c.fillStyle='#00000073';
    c.fillRect(0,329,w,9);
  });
  const patches=new T.MeshBasicMaterial({map:rayMask,color:'#ffb661',transparent:true,opacity:.29,
    blending:T.AdditiveBlending,depthWrite:false});
  const rect=new T.PlaneGeometry(3.09,4.32);
  const p=rect.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+p.getY(i)*.34);
  mesh(fixed,rect,patches,-.17,.017,.28).rotation.x=up;
  // The desk lamp casts a small amber pool even during the rain.
  const deskLight=glow('#ff9848',.28);
  panel(.452,.744,-2.123,.421,.565,deskLight,0,up);
  shadow(.51,.74,-2.06,.292,.29);
  for(const dx of [-.143,.143])for(const dz of [-.135,.135])
    shadow(-.35+dx,.004,-1.48+dz,.17,.15);
  shadow(1.93,.006,-.29,.92,3.42);
  const bloom=glow('#ff8c4a',.27);
  panel(0,1.862,-2.261,5.5,4.7,bloom);
  const starLamp=buildStarLamp(kit,scene);
  kit.bake();
  scene.add(fixed);
  const hemi=new T.HemisphereLight('#fff4ff','#ffcab1',1.63);
  const key=new T.DirectionalLight('#ffd2a5',2.24);
  key.position.set(2,3,-4);
  const fill=new T.DirectionalLight('#fff2e4',1.23);
  fill.position.set(-3,4,3);
  const lamp=new T.PointLight('#ffb264',1.16,2.15,1.55);
  lamp.position.set(.53,1.084,-1.993);
  const nook=new T.PointLight('#ff8956',.82,1.19,1.3);
  nook.position.set(2.237,1.2,-1.055);
  scene.add(hemi,key,fill,lamp,nook);
  scene.background=new T.Color('#633345');

  const evening=new T.Color('#ffd2a5'), night=new T.Color('#7594ff');
  const daylight=new T.Color('#fff4ff'), moonlight=new T.Color('#9283e3');
  const amber=new T.Color('#ff8c4a'), blue=new T.Color('#658bff');
  let natural=0;
  const sky={from:0,to:0,start:-1000}, slide={from:0,to:0,start:-1000};
  function door(open,nest){
    const next=!open ? 0 : (nest ? .847 : 1.223);
    if(slide.to!==next)Object.assign(slide,{from:closetDoor.position.x,to:next,start:performance.now()});
  }
  let projector=0,unlatched=false;
  function seatChanged(seated){
    starLamp.select(projector,seated===true);
    door(unlatched,seated==='nook');
  }
  function update(look,open,playing,seated,slideNumber=0,view=null){
    bay.set(view);
    projector=slideNumber;
    unlatched=open;
    seatChanged(seated);
    ring.visible=playing.includes('guitar');
    if (sky.to!==look) Object.assign(sky,{from:natural,to:look,start:performance.now()});
    if(reducedMotion()) animate(Infinity);
  }
  function animate(now){
    const a=T.MathUtils.smoothstep(now-sky.start,0,600);
    const b=T.MathUtils.smoothstep(now-slide.start,0,410);
    const power=starLamp.advance(now);
    const shore=bay.advance(now,now===Infinity&&reducedMotion());
    natural=T.MathUtils.lerp(sky.from,sky.to,a);
    const t=T.MathUtils.lerp(natural,1,power);
    const festival=bay.level();
    overhead.color.set('#fff4d3').multiplyScalar((1-.87*power)*(1-.47*festival));
    halo.opacity=.74-.41*power-.38*festival;
    key.intensity=2.24-1.49*power;
    nook.intensity=.82-.63*power;
    closetDoor.position.x=T.MathUtils.lerp(slide.from,slide.to,b);
    skies[1].opacity=t;
    hemi.color.lerpColors(daylight,moonlight,t);
    ceiling.color.lerpColors(daylight,night,t);
    key.color.lerpColors(evening,night,t);
    fill.intensity=1.23-t*.99;
    hemi.intensity=1.63-t*.73;
    patches.color.copy(key.color);
    patches.opacity=(.34-.23*t)*(1-.78*rain.amount());
    deskLight.opacity=.28+.28*t;
    bloom.color.lerpColors(amber,blue,t);
    deskLamp.lamp.color.setScalar(1-.53*festival-.4*power);
    deskLamp.aura.opacity=.17+.09*t-.15*festival-.13*power;
    lamp.intensity=.79+t*.56+rain.amount()*.63;
    bloom.opacity=.27-.19*rain.amount();
    lamp.intensity*=(1-.82*power)*(1-.57*festival);
    hemi.intensity*=1-.54*power-.18*festival;
    bloom.opacity*=(1-.89*power)*(1-.75*festival);
    if(a===1)sky.start=-Infinity;
    if(b===1)slide.start=-Infinity;
    return a<1||b<1||starLamp.moving()||shore;
  }
  function holdMeteor(hold){
    // Freeze the whole slide, including room lighting, for a reproducible print.
    starLamp.hold(hold);
    if(projector)animate(Infinity);
  }
  let park;
  const parkLens=()=>park??=buildParkLens(scene,table);
  return {bench,crane,parkLens,dispose(release){bench.dispose();park?.dispose(release);crane.dispose(release);},update,animate,bay,setNotes,rain,seatChanged,holdMeteor,showPhotos:wallPhotos.show,slotAt:wallPhotos.slotAt};
}
