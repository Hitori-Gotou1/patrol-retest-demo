import * as T from 'three';
import { reducedMotion } from '../room/preferences.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildInstruments } from './instruments.js';
import { buildDesk } from './desk.js';
import { items, stageY, tracks } from './layout.js';
import { print, timber, wall, marquee, city, cloth, gig, wash } from './prints.js';

// Most of the room is stationary. Bake local transforms once so that every
// knob and fret doesn't cost a draw call, including on low-power phones.
function batch(root) {
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(geometry);
  });
  root.clear();
  batches.forEach((list, material) => {
    const geometry = mergeGeometries(list);
    root.add(new T.Mesh(geometry, material));
  });
}

export const looks = [
  { name:'霓虹合奏', colors:['#ff5299','#ffc453','#5acfff','#ff665a'], fill:'#ffe0f7', side:'#ac7bff' },
  { name:'琥珀暖场', colors:['#ff7639','#ffda87','#ffb445','#ff7939'], fill:'#ffdb97', side:'#ff8a52' },
  { name:'午夜蓝调', colors:['#8670ff','#59cfff','#8c79ff','#36e8ef'], fill:'#a7c6ff', side:'#485cff' }
];

export function buildRoom(scene) {
  const fixed = new T.Group();
  const palette = new Map();
  const paint = ink => {
    if (typeof ink !== 'string') return ink;
    if (!palette.has(ink)) palette.set(ink, new T.MeshLambertMaterial({color:ink}));
    return palette.get(ink);
  };
  const lit = color => new T.MeshBasicMaterial({ color });
  function mesh(parent, geometry, color, x,y,z) {
    const obj = new T.Mesh(geometry, paint(color));
    parent.add(obj);
    obj.position.set(x,y,z);
    return obj;
  }
  function box(x,y,z,w,h,d,color,ry=0,parent=fixed) {
    const obj = mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
    obj.rotation.y = ry;
    return obj;
  }
  function rod(x,y,z,r,h,color,parent=fixed) {
    return mesh(parent,new T.CylinderGeometry(r,r,h,16),color,x,y,z);
  }
  function panel(x,y,z,w,h,mat,ry=0,rx=0,parent=fixed) {
    const obj=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    obj.rotation.set(rx,ry,0,'YXZ');
    return obj;
  }
  function cable(coords, thickness=.014, color=ink) {
    const line=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    mesh(fixed,new T.TubeGeometry(line,coords.length*5,thickness,6,false),color,0,0,0);
  }
  const ink='#191629', trim='#58475b', brass='#bd7b54', paper='#ffe1ad', dark='#2a2032';
  const bulb=lit('#fff0bf'), pink=lit('#ff6e9a'), mint=lit('#93fed9');
  const up=-Math.PI/2, turn=Math.PI/2;
  const aura = print(128,128,wash);
  const glow = (color,opacity) => new T.MeshBasicMaterial({
    color, map:aura, transparent:true, opacity, depthWrite:false, blending:T.AdditiveBlending
  });
  const contact=new T.MeshBasicMaterial({map:aura,transparent:true,color:0x03010b,opacity:.87,depthWrite:false});
  const shadow=(x,y,z,w,d)=>panel(x,y+.008,z,w,d,contact,0,up);
  const poster=new T.MeshBasicMaterial({map:print(512,768,gig)});
  const wood=new T.MeshLambertMaterial({map:print(1536,1536,timber)});
  const brick=new T.MeshLambertMaterial({map:print(1024,512,wall)});
  const rug=new T.MeshLambertMaterial({map:print(768,512,cloth)});
  panel(0,0,0,11.6,9,wood,0,up);
  panel(0,4.25,0,11.6,9,ink,0,turn);
  panel(0,2.1,-4.5,11.6,4.3,brick);
  panel(0,2.1,4.5,11.6,4.3,brick,Math.PI);
  box(0,.075,-2.8,11.6,.15,3.4,dark);
  panel(0,.16,-2.8,11.6,3.4,wood,0,up);
  box(0,.12,-1.093,11.6,.04,.038,brass);
  for(let i=-13;i<=13;i++) box(i*.42,.064,-1.074,.22,.014,.018,i%3?bulb:pink);
  panel(0,.169,-2.93,3.04,2.35,rug,0,up);
  // Pleated velvet and a neon screenprint at the back of the riser.
  for(let i=0;i<78;i++){
    const z=i%2?-.02:.02;
    box((i-38.5)*.113,2.16,-4.36+z,.17,4.04,.099,i%2?'#5d2448':'#8b3356',i%2?-.49:.49);
  }
  box(0,2.7,-4.19,4.46,1.33,.055,'#301933');
  for (const y of [2.025,3.375]) box(0,y,-4.143,4.5,.024,.032,brass);
  const sign=new T.MeshBasicMaterial({map:print(1200,384,marquee),transparent:true,depthWrite:false});
  panel(0,2.69,-4.135,4.34,1.388,sign);
  panel(0,2.62,-4.12,5.7,2.9,glow('#ff337a',.23));
  // Overhead battens, structural beams, wiring and side fill.
  for(const z of [-3.89,-1.58,.51,2.61,4.29]){
    box(0,4.1,z,11.6,.2,.13,dark);
    box(0,3.99,z,11.6,.024,.16,trim);
    if(z>0)for(const x of [-3.45,3.45]){
      box(x,3.98,z,1.9,.08,.21,ink);
      box(x,3.92,z,1.8,.06,.094,bulb);
      panel(x,3.87,z,3.2,.92,glow('#ffad74',.35),0,turn);
    }
  }
  for(const x of [-5,-2.17,2.17,5]) box(x,4.21,0,.06,.08,9,trim);
  for(const z of [-2.34,-1.26]){
    cable([[-5.7,3.98,z],[-3.95,3.48,z],[-1.68,3.94,z],[1.24,3.71,z],[2.6,3.88,z],[4.83,3.51,z],[5.77,4,z]],.019);
  }
  for(const h of [3.67,3.93]) box(0,h,-1.58,10,.045,.06,trim);
  for(let i=-16;i<=16;i++) box(i*.3,3.8,-1.58,.04,.39,.037,trim).rotation.z=i%2?.84:-.84;
  const lamps=[];
  const beamMap = print(64,128,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#fffffffa');g.addColorStop(.5,'#ffffff53');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  for(const [i,x] of [-2.95,-.99,.99,2.95].entries()){
    const color=looks[0].colors[i];
    const lamp=lit(color), halo=glow(color,.69), pool=glow(color,.52);
    const shaft = new T.MeshBasicMaterial({map:beamMap, color, transparent:true, opacity:.16,
      depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide, forceSinglePass:true});
    lamps.push([lamp,halo,pool,shaft]);
    rod(x,3.6,-1.58,.077,.24,ink);
    rod(x,3.445,-1.58,.198,.3,dark);
    rod(x,3.31,-1.58,.204,.035,trim);
    rod(x,3.268,-1.58,.165,.057,lamp);
    rod(x,3.235,-1.58,.121,.02,bulb);
    panel(x,3.25,-1.365,1.29,1.2,halo);
    const cone=mesh(fixed,new T.CylinderGeometry(.13,1.18,3.18,20,1,true),shaft,x,1.68,-1.97);
    cone.rotation.x=.24;
    panel(x,1.62,-4.084,3.9,4.91,pool);
    panel(x,.187,-2.63,3.36,2.63,pool,0,up);
    const reflection=glow(color,.24);
    lamps[i].push(reflection);
    panel(x,.024,-.12,2.2,5.3,reflection);
  }
  const sideGlow=glow('#a579ff',.44);
  for (const side of [-1,1]) {
    const rot=-side*turn;
    panel(5.8*side,2.1,0,9,4.3,brick,rot);
    box(5.72*side,.16,0,.11,.32,9,ink);
    for(const z of [-4.3,-1.3,2.24,4.4]){
      box(5.69*side,2.12,z,.2,4.24,.17,dark);
      box(5.57*side,1.88,z,.045,3.15,.042,brass);
    }
    for(let j=0;j<8;j++){
      box(5.63*side,1.76,-4.12+j*.36,.18,3.06,.21,trim);
    }
    for(let i=0;i<3;i++){
      box(side*(4.68+i*.175),2.06,-4.19,.047,3.33,.05,bulb);
      panel(side*(4.68+i*.175),2.1,-4.14,.57,4,sideGlow);
    }
    // Stacked PA speakers, with concentric rings and a high-frequency horn.
    const stand=new T.Group();
    fixed.add(stand);
    stand.position.set(4.44*side,.16,-2.8);
    stand.rotation.y=-.35*side;
    box(0,1.07,0,.91,2.14,.81,ink,0,stand);
    box(0,1.07,.408,.86,2.08,.03,trim,0,stand);
    box(0,1.07,.429,.81,2.03,.024,dark,0,stand);
    for(const y of [.49,1.3]){
      for(const [r,d,color] of [[.373,.451,ink],[.35,.467,trim],[.31,.48,ink],[.112,.499,trim]]){
        rod(0,y,d,r,.028,color,stand).rotation.x=turn;
      }
    }
    box(0,1.88,.45,.67,.21,.04,ink,0,stand);
    box(0,1.88,.475,.47,.067,.04,trim,0,stand);
    box(.318,2.02,.47,.038,.019,.03,mint,0,stand);
    shadow(side*4.44,.16,-2.8,1.96,1.64);
    for (const z of [2.89,3.82]) {
      panel(5.77*side,2.14,z,.81,1.21,poster,rot).rotateZ(z>3?-.07:.06);
      box(5.745*side,2.74,z,.01,.065,.33,paper);
    }
    panel(5.51*side,2.17,1.1,6,4,sideGlow,rot);
    for(const x of [2.45,3.28,4.11,4.94]) {
      box(x*side,2.25,4.39,.68,2.14,.17,dark);
      for(let i=0;i<6;i++) box((x+i*.1-.25)*side,2.25,4.27,.06,1.98,.085,trim);
    }
  }
  // Studio window, blinds, and a late train skyline.
  box(-5.68,2.08,.45,.12,1.81,3.33,ink);
  panel(-5.6,2.08,.45,3.22,1.64,new T.MeshBasicMaterial({map:print(1024,512,city)}),turn);
  for(const z of [-.12,.98]) box(-5.57,2.08,z,.06,1.66,.044,dark);
  for(let i=0;i<4;i++) box(-5.54,2.89-.084*i,.45,.077,.05,3.24,trim);
  box(-5.56,1.24,.45,.22,.075,3.37,brass);
  for(const z of [-.79,.11,1.02,1.9]) {
    box(5.72,2.55,z,.15,1.85,.81,ink);
    for(let j=0;j<8;j++) box(5.61,2.55,z-.33+j*.095,.085,1.77,.049,brass);
  }
  panel(5.548,2.42,.54,.99,1.49,poster,-turn);
  for(const z of [-.69,1.76]) box(5.5,2.33,z,.09,1.15,.035,pink);
  // Lounge with a low table and a set of four cans.
  box(-5.01,.25,.52,1,.34,2.73,'#65283f');
  box(-5.4,.64,.52,.24,.69,2.74,'#8c344b').rotation.z=.09;
  for(const z of [-.765,1.8]) box(-5.01,.47,z,1.04,.49,.2,'#992f4a');
  for(const z of [-.26,.52,1.3]){
    box(-4.925,.48,z,.79,.19,.761,'#b44763');
    box(-5.24,.75,z,.24,.49,.76,'#ab3a57').rotation.z=.18;
  }
  for(const [z,color] of [[1.45,paper],[-.38,'#ffaf45']]){
    box(-5,.83,z,.24,.46,.46,color,.23).rotateZ(.36).rotateX(-.19);
  }
  shadow(-5,0,.52,2,4);
  panel(-3.81,.01,.2,1.97,3.12,rug,0,up);
  box(-3.46,.429,0,.98,.093,1.4,brass);
  for(const x of [-3.86,-3.06])for(const z of [-.62,.62])box(x,.218,z,.059,.434,.059,ink);
  for(const [i,t] of tracks.entries()){
    const z=i*.165-.45;
    rod(-3.63,.577,z,.058,.2,t.color);
    rod(-3.63,.679,z,.055,.009,paper);
    rod(-3.63,.58,z,.059,.018,paper);
  }
  box(-3.35,.49,.3,.37,.022,.45,paper,.25);
  for(let i=0;i<6;i++)box(-3.34,.504,.19+i*.04,.23,.003,.01,trim,.25);
  // Fire door with lit window, exit plate and steel crash bar.
  box(0,1.32,4.45,1.85,2.64,.16,ink);
  box(0,1.26,4.345,1.63,2.51,.09,'#8f3047');
  box(0,1.83,4.26,.7,.85,.1,dark);
  box(0,1.83,4.2,.58,.72,.04,bulb);
  box(0,1.04,4.21,1.45,.1,.13,trim);
  box(0,1.04,4.134,1.41,.06,.022,paper);
  box(0,.184,4.28,1.62,.36,.04,trim);
  box(0,2.92,4.34,.98,.37,.19,ink);
  panel(0,2.92,4.229,.9,.295,new T.MeshBasicMaterial({map:print(384,128,c=>{
    c.fillStyle='#3c9980'; c.fillRect(0,0,384,128); c.fillStyle='#fff'; c.textAlign='center';
    c.font='bold 72px sans-serif'; c.fillText('←  EXIT',192,90);
  })}),Math.PI);
  panel(0,2.92,4.18,2,1.02,glow('#46ffc0',.34),Math.PI);
  panel(0,.017,3.74,2.3,2,glow('#ffc566',.34),0,up);
  for(const x of [-1.37,1.37])panel(x,1.85,4.46,.73,1.1,poster,Math.PI);
  // Road cases and colour-coded latches.
  function flight(x,y,z,w,h,d) {
    box(x,y+h/2,z,w,h,d,dark);
    for(const dy of [.035,h-.17,h-.04]) box(x,y+dy,z,w+.03,.034,d+.03,trim);
    for(const dx of [-.42,.42]) {
      box(x+dx*w,y+h/2,z,.046,h+.02,d+.036,trim);
      box(x+dx*w,y+h-.16,z,.088,.142,d+.05,brass);
    }
    box(x,y+h-.18,z,w*.26,.075,d+.04,paper);
    shadow(x,y,z,w*1.5,d*1.52);
  }
  for(const side of [1,-1]) {
    for(const x of [2.95,4.24]) flight(x*side,0,3.89,1.2,.69,.68);
    flight(3.34*side,.7,3.88,1.32,.53,.64);
  }
  flight(2.91,.16,-3.4,1.14,.94,.81);
  flight(2.91,1.11,-3.4,1.05,.51,.79);
  const models = {...buildInstruments(), desk:buildDesk()};
  for(const [id,obj] of Object.entries(models)){
    const [x,z,w,d,,yaw]=items[id],y=stageY(z);
    obj.position.set(x,y,z);
    obj.rotation.y=yaw;
    fixed.add(obj);
    shadow(x,y+.008,z,w*1.76,d*1.6);
  }
  for (const [x,z] of [[-2.06,-.5],[2.06,-.5],[0,-.48],[-2.54,1.06]]){
    for (const sign of [-1,1]) box(x,.008,z,.31,.007,.045,'#f8d891',.72*sign);
  }
  cable([[-1.68,.52,-1.63],[-1.6,.19,-1.41],[-2.1,.18,-1.28],[-3.1,.18,-1.78],[-3.27,.18,-2.43],[-2.66,.51,-2.61]]);
  cable([[.86,.186,-1.52],[1.4,.18,-1.47],[1.57,.18,-1.92],[2.42,.18,-1.76],[3.26,.18,-2.38],[3.5,.18,-3.24]]);
  cable([[4.97,.37,-.59],[4.19,.023,-.86],[3.63,.022,-.67],[3.5,.022,-.18],[3.96,.022,-.25],[4,.022,-.63],[3,.022,-1.06],[3,.19,-1.22],[3.17,.18,-2.16]]);
  // The cardboard keepsake opens around a real hinge.
  const carton=new T.Group(),lid=new T.Group();
  const [bx,bz]=items.box;
  carton.position.set(bx,0,bz);
  carton.rotation.y=-.18;
  for (const s of [-1,1]){
    box(0,.302,s*.339,.76,.6,.027,'#c68a51',0,carton);
    box(.37*s,.302,0,.024,.6,.68,'#cc935f',0,carton);
  }
  box(0,.13,0,.76,.22,.68,'#75472f',0,carton);
  box(0,.338,.356,.28,.169,.014,paper,0,carton);
  for(let i=0;i<6;i++)box(.05+i*.009,.34,.365,.004,.11,.006,ink,0,carton);
  for (const [i,t] of tracks.entries()){
    box(-.246+i*.16,.39,.01,.144,.39,.42,t.color,0,carton).rotation.z=-.12;
    box(-.22+i*.16,.59,.01,.09,.015,.31,paper,0,carton);
  }
  lid.position.set(0,.624,-.359);
  box(0,0,.36,.81,.067,.74,'#dfab74',0,lid);
  box(0,.036,.36,.136,.008,.74,'#f7d389',0,lid);
  carton.add(lid);
  shadow(bx,0,bz,1.4,1.3);
  scene.add(carton);
  batch(fixed);
  scene.add(fixed);
  const hemi=new T.HemisphereLight(0xffe0f7,0xb3819c,1.45);
  const key=new T.DirectionalLight(0xfff1d4,2.07);
  key.position.set(-3,6,4);
  const rim=new T.DirectionalLight(0xffabc7,1.25);
  rim.position.set(4,5,-6);
  scene.add(hemi,key,rim);
  scene.background=new T.Color(ink);
  scene.fog=new T.FogExp2('#361b36',.039);

  const rings = tracks.map(t=>{
    const [x,z,w]=items[t.id];
    const ring=mesh(scene,new T.RingGeometry(w*.64,w*.64+.024,52),lit(t.color),x,.195,z);
    ring.rotation.x=up;
    ring.visible=false;
    return ring;
  });
  // Fade from the actual colour, so a second tap mid-change never flashes
  // the old preset. The hinged lid and the lights can move independently.
  let lidMotion, lighting, lastOpen=false, lastLook=0;
  function update(look, open, playing) {
    if (look!==lastLook) {
      const mode=looks[look];
      const colors=[];
      function fade(color,to) { colors.push({color,from:color.clone(),to:new T.Color(to)}); }
      lamps.forEach((list,i)=>list.forEach(m=>fade(m.color,mode.colors[i])));
      fade(hemi.color,mode.fill);
      fade(rim.color,mode.side);
      fade(sideGlow.color,mode.side);
      lighting={colors,start:performance.now()};
      lastLook=look;
    }
    if (open!==lastOpen) {
      lidMotion={from:lid.rotation.x,to:open?-1.89:0,start:performance.now()};
      lastOpen=open;
    }
    if ((lighting||lidMotion) && reducedMotion()) animate(Infinity);
    rings.forEach((ring,i)=>{ring.visible=playing.includes(tracks[i].id);});
  }
  function animate(now) {
    if (lighting) {
      const t=T.MathUtils.smoothstep(now-lighting.start,0,280);
      for (const {color,from,to} of lighting.colors) color.lerpColors(from,to,t);
      if (t===1) lighting=null;
    }
    if (lidMotion) {
      const t=T.MathUtils.smoothstep(now-lidMotion.start,0,320);
      lid.rotation.x=T.MathUtils.lerp(lidMotion.from,lidMotion.to,t);
      if (t===1) lidMotion=null;
    }
    return !!(lighting||lidMotion);
  }
  return { update, animate };
}
