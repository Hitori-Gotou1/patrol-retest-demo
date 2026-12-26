import * as T from 'three';
import { reducedMotion } from '../room/preferences.js';
import { buildRecordDesk } from './recordDesk.js';
import { buildBed } from './bed.js';
import { buildInstruments } from './instruments.js';
import { createKit } from './kit.js';
import { home } from './homeLayout.js';
import { validRiff } from './tapes.js';
import { buildWall } from './photoWall.js';
import { wetWindow } from './windowRain.js';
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
  rod(0,2.643,lightZ,.388,.018,lit('#fff4d3'));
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
  for(const x of [-1.47,0,1.47])box(x,1.79,-2.68,.056,1.84,.086,wood);
  for(const y of [.91,2.67])box(0,y,-2.641,3.1,.067,.345,wood);
  box(0,2.435,-2.68,2.95,.039,.071,wood);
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
  rod(.51,.764,-2.06,.105,.035,wood);
  rod(.51,1,-2.06,.015,.48,wood);
  mesh(fixed,new T.CylinderGeometry(.087,.158,.189,18),lit('#ffe299'),.51,1.22,-2.06);
  panel(.51,1.142,-1.888,1.03,1.07,halo);
  cable([[1.17,.26,-1.73],[1.34,.034,-1.52],[1.03,.02,-1.314],
    [.745,.023,-1.41],[.84,.02,-1.884],[.64,.3,-2.19]],.012,ink);

  // A sliding closet panel reveals the tiny practice nook.
  const closetDoor=new T.Group();
  scene.add(closetDoor);
  const closetWood='#a86050';
  box(2.83,1.225,-.32,.06,2.45,2.53,closetWood);
  for(const z of [-1.57,.93])box(2.36,1.26,z,1.062,2.52,.09,wood);
  for(const y of [.075,1.85,2.485])box(2.36,y,-.32,1.083,.095,2.59,wood);
  for(const z of [-.93,.29]){
    const moving=z<0;
    const parent=moving?closetDoor:fixed,x=moving?1.815:1.902;
    box(x,.971,z,.051,1.687,1.226,cream,0,parent);
    for(const edge of [-.588,.588])box(x-.025,.971,z+edge,.057,1.687,.047,wood,0,parent);
    for(const h of [.161,1.778])box(x-.027,h,z,.051,.056,1.219,wood,0,parent);
    const handle=z+(moving?.472:-.472);
    rod(x-.047,1.074,handle,.063,.031,closetWood,parent).rotation.z=turn;
    rod(x-.066,1.074,handle,.043,.02,ink,parent).rotation.z=turn;
    box(1.916,2.18,z,.035,.497,1.18,shell);
    rod(1.886,2.18,handle,.034,.036,closetWood).rotation.z=turn;
  }
  for(const [z,color] of [[-.78,'#fac666'],[-1.06,'#79cbd6']])
    box(1.78,1.52,z,.051,.243,.243,color,0,closetDoor).rotation.x=.24;
  // Two taped proof sheets from the first upload.
  const proof=new T.MeshLambertMaterial({map:print(384,486,c=>{
    c.fillStyle='#fff1ce';c.fillRect(0,0,384,486);
    c.fillStyle='#c35075';c.fillRect(15,16,354,132);
    c.fillStyle='#fff7df';c.font='italic 900 56px sans-serif';c.fillText('REC  01',49,86);
    c.font='bold 19px monospace';c.fillText('BEDROOM SESSIONS',52,123);
    for(let i=0;i<6;i++){
      c.fillStyle=i<4?'#4d3959':'#ae8f93';
      c.fillRect(38,177+43*i,25,25);c.fillRect(82,185+43*i,182+i%3*27,8);
    }
    c.fillStyle='#e97597';c.fillRect(0,453,384,33);
  })});
  panel(1.856,1.387,.421,.413,.528,proof,-turn).rotateZ(-.13);
  box(1.838,1.658,.463,.009,.062,.174,'#ffba8f').rotation.x=-.14;
  // Cushion, music stand, a small amp and a string of tiny lights inside.
  const pad=mesh(fixed,new T.SphereGeometry(1,20,10),pink,2.207,.223,-1.078);
  pad.scale.set(.347,.142,.315);
  const pillow=mesh(fixed,new T.SphereGeometry(1,18,10),shell,2.598,.525,-1.13);
  pillow.scale.set(.174,.432,.344);pillow.rotation.z=-.29;
  box(2.377,.369,-.589,.336,.48,.395,ink);
  for(let i=0;i<12;i++)box(2.203,.308+i*.021,-.589,.02,.009,.342,'#ae8570');
  for(let i=0;i<4;i++)rod(2.187,.55,-.71+i*.08,.023,.021,shell).rotation.z=turn;
  for(let i=0;i<8;i++){
    const z=-1.44+i*.146, y=1.725-.17*Math.sin(i*.45);
    mesh(fixed,new T.SphereGeometry(.031,8,6),bulb,2.136,y,z);
    panel(2.09,y,z,.35,.35,halo,-turn);
  }
  panel(2.76,1.18,-.945,.68,.38,new T.MeshBasicMaterial({map:print(512,286,c=>{
    c.fillStyle='#482644';c.fillRect(0,0,512,286);
    c.textAlign='center';c.fillStyle='#ffb7be';c.font='bold 99px monospace';c.fillText('● REC',256,147);
    c.fillStyle='#ffe7ba';c.font='bold 42px sans-serif';c.fillText('ひとりの練習室',256,222);
  })}),-turn);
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
  decorate(kit,score);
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
  const sky={from:0,to:0,start:-1000}, slide={from:0,to:0,start:-1000};
  function update(look,open,playing){
    ring.visible=playing.includes('guitar');
    if (sky.to!==look) Object.assign(sky,{from:skies[1].opacity,to:look,start:performance.now()});
    const next=open?1.223:0;
    if(slide.to!==next)Object.assign(slide,{from:closetDoor.position.z,to:next,start:performance.now()});
    if(reducedMotion()) animate(Infinity);
  }
  function animate(now){
    const a=T.MathUtils.smoothstep(now-sky.start,0,600);
    const b=T.MathUtils.smoothstep(now-slide.start,0,410);
    const t=T.MathUtils.lerp(sky.from,sky.to,a);
    closetDoor.position.z=T.MathUtils.lerp(slide.from,slide.to,b);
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
    lamp.intensity=1.16+t*.73+rain.amount()*.85;
    bloom.opacity=.27-.19*rain.amount();
    if(a===1)sky.start=-Infinity;
    if(b===1)slide.start=-Infinity;
    return a<1||b<1;
  }
  return {update,animate,setNotes,rain,showPhotos:wallPhotos.show,slotAt:wallPhotos.slotAt};
}
