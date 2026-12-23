import * as T from 'three';
import { batch } from './kit.js';
import { readSlot } from './tapes.js';
import { print } from './prints.js';
import { items, tracks } from './layout.js';

const ink='#272035', cream='#fff0c6', red='#b53847';

// Four shells across two rows, a shipping label and two stickers share one print.
function artwork(c) {
  function block(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function label(text,x,y,size,color=ink,font='monospace'){
    c.font='900 '+size+'px '+font;
    c.fillStyle=color;
    c.textAlign='center';
    c.fillText(text,x,y);
  }
  function disc(x,y,r,color){
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function sticker(x,y,w,h,color,tilt){
    c.save();c.translate(x,y);c.rotate(tilt);
    block(-w/2+3,-h/2+6,w,h,'#3313214a');
    block(-w/2,-h/2,w,h,color);
  }
  tracks.forEach(({color},i)=>{
    c.save();c.translate(i%2*512,(i>>1)*304);
    block(0,0,512,304,color);
    block(20,16,472,236,ink);
    block(26,22,460,224,cream);
    block(33,29,446,206,color);
    block(39,35,102,66,ink);
    label('0'+(i+1),90,90,62,cream);
    label('DEMO',250,87,57);
    for(let n=0;n<3;n++)block(364,43+n*20,95-17*n,12,ink);
    block(43,106,426,120,ink);
    block(182,130,148,72,'#745061');
    block(186,135,140,60,'#e6bca1');
    for (let n=0;n<7;n++)block(206+n*16,135,4,n%3?13:22,ink);
    for(const x of [123,389]){
      c.save();c.translate(x,166);
      disc(0,0,54,'#36283e');
      disc(0,0,44,cream);
      disc(0,0,29,ink);
      c.rotate(x/15+i);
      for(let j=0;j<6;j++){
        block(-6,19,12,19,cream);
        c.rotate(Math.PI/3);
      }
      c.restore();
    }
    block(91,258,330,46,ink);
    for (const x of [117,184,328,395])disc(x,281,11,'#a57d82');
    for(const x of [12,500])for(const y of [13,291]){
      disc(x,y,6,ink);
      block(x-4,y-1,8,2,cream);
    }
    c.save();
    c.beginPath();c.rect(42,108,426,116);c.clip();
    c.transform(1,0,-.63,1,0,0);
    for(const x of [226,460]) {
      block(x,102,27,130,'#ffffff1b');
      block(x+32,102,7,130,'#ffffff1b');
    }
    c.restore();
    c.restore();
  });
  c.translate(0,608);
  // Lid exterior. A sealed strip, a skewed paper label, inked shipping marks.
  block(0,0,512,416,'#da9e64');
  for(let i=1;i<512;i+=6)block(i,0,2,416,'#522d240b');
  for(let i=0;i<550;i++)block(i*251%512,i*i*23%416,1+i%7,1,'#6639352e');
  block(205,0,102,416,'#ffdf94');
  for(const x of [210,298])block(x,0,4,416,'#c98950');
  sticker(248,196,380,216,cream,-.103);
  label('排练带',0,15,94,ink,'sans-serif');
  block(-149,38,298,4,red);
  label('DEMO TAPES',0,82,41,red);
  c.restore();
  sticker(425,104,102,89,red,.15);
  label('★',0,28,77,cream,'sans-serif');
  c.restore();
  label('↑↑',76,390,65,ink);
  for(let i=0;i<17;i++)block(346+8*i,359,i%3?3:6,28,ink);
  c.translate(512,0);
  block(0,0,512,208,cream);
  block(11,10,490,188,red);
  block(15,14,482,180,cream);
  label('排练带',199,116,103,ink,'sans-serif');
  label('D E M O   T A P E S',199,173,27,red);
  block(369,27,113,152,red);
  label('↑↑',426,135,95,cream);
  c.translate(0,208);
  block(0,0,512,208,cream);
  block(9,9,494,190,ink);
  label('STARRY',256,110,105,cream,'sans-serif');
  tracks.forEach(({color},i)=>label('★',113+i*95,180,68,color,'sans-serif'));
}

export function buildTapeBox(scene,kit) {
  const {box,panel,mesh,shadow,fixed,up}=kit;
  const [x,z,,,,yaw]=items.box;
  const paper=new T.MeshBasicMaterial({map:print(1024,1024,c=>{
    c.save();artwork(c);c.restore();
  })});
  // Only repaint the label strips on an actual save/erase, never during playback.
  const names=[];
  function labelTapes(){
    const ctx=paper.map.image.getContext('2d');
    tracks.forEach(({color},i)=>{
      const name=readSlot(i).take?.title||'DEMO';
      if (names[i]===name)return;
      names[i]=name;
      ctx.save();
      ctx.translate(i%2*512,(i>>1)*304);
      ctx.fillStyle=color;
      ctx.fillRect(148,36,210,65);
      ctx.fillStyle=ink;
      ctx.font='900 54px sans-serif';
      ctx.textAlign='center';
      const letters=Array.from(name);
      const label=letters.length<=6?name:letters.slice(0,5).join('')+'…';
      ctx.fillText(label,253,88,202);
      ctx.restore();
      paper.map.needsUpdate=true;
    });
  }
  labelTapes();
  function patch(group,x,y,z,w,h,u,v,tw,th,rx=0) {
    const face=panel(x,y,z,w,h,paper,0,rx,group);
    const uv=face.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(u+1+uv.getX(i)*(tw-2))/1024,1-(v+1+(1-uv.getY(i))*(th-2))/1024);
    }
    return face;
  }
  const carton=new T.Group();
  carton.position.set(x,0,z);
  carton.rotation.y=yaw;
  fixed.add(carton);
  shadow(x,0,z,1.4,1.3);
  const kraft='#cc935f', fold='#975d40', dark='#2a2032', tape='#f7d389';
  box(0,.042,0,.755,.08,.67,fold,0,carton);
  box(0,.28,0,.62,.42,.41,dark,0,carton);
  for(const side of [-1,1]){
    box(0,.298,side*.337,.76,.59,.026,kraft,0,carton);
    box(.368*side,.298,0,.024,.59,.65,kraft,0,carton);
    box(.31*side,.3,.352,.054,.587,.005,tape,0,carton);
    box(.381*side,.298,0,.006,.59,.12,tape,0,carton);
    box(.368*side,.592,0,.025,.004,.65,fold,0,carton);
    box(0,.592,side*.337,.76,.004,.027,fold,0,carton);
    patch(carton,.382*side,.446,-.196,.116,.113,883,637,109,147).rotation.y=side*Math.PI/2;
    for(let n=0;n<19;n++)box(.036*(n-9),.595,side*.337,.006,.002,.021,kraft,.53,carton);
  }
  patch(carton,0,.336,.354,.53,.222,512,608,512,208).rotation.z=.033;
  const hinge=new T.Group(), lid=new T.Group(), rack=new T.Group();
  box(0,0,.353,.804,.052,.719,kraft,0,lid);
  box(0,.011,.353,.806,.009,.721,fold,0,lid);
  box(0,-.027,.353,.714,.009,.636,fold,0,lid);
  box(0,0,.715,.16,.054,.006,tape,0,lid);
  patch(lid,0,.027,.353,.795,.711,0,608,512,416,up);
  patch(lid,0,-.033,.473,.53,.212,512,816,512,208,-up).rotateZ(-.07);
  for(const side of [-1,1])box(.259*side,-.035,.55-.018*side,.126,.004,.043,tape,side*.62,lid);
  // A two-step insert slides out only once the hinge clears the top cassette.
  // Batch the moving parts in their own local spaces before placing the hinge.
  for(const row of [0,1]){
    const y=row ? .672 : .833, depth=row ? .125 : -.097;
    box(0,y-.184,depth,.68,.192,.224,dark,0,rack);
    box(0,y-.09,depth+.083,.68,.033,.027,fold,0,rack);
    for(const col of [0,1]){
      const i=2*row+col, shell=new T.Group();
      shell.position.set(col ? .169 : -.169,y,depth);
      shell.rotation.x=-.65;
      rack.add(shell);
      box(0,0,0,.32,.198,.037,tracks[i].color,0,shell);
      box(0,0,-.002,.321,.199,.005,dark,0,shell);
      patch(shell,0,0,.0196,.31,.188,512*col,304*row,512,304);
      patch(shell,0,0,-.0196,.31,.188,512*col,304*row,512,304).rotation.y=Math.PI;
      for(const side of [-1,1]){
        mesh(shell,new T.TorusGeometry(.031,.003,5,20),dark,.0805*side,-.009,.02);
      }
    }
  }
  batch(lid);
  batch(rack);
  lid.position.set(0,.621,-.351);
  hinge.position.copy(carton.position);
  hinge.rotation.y=yaw;
  hinge.add(lid,rack);
  scene.add(hinge);
  function reveal(amount){
    lid.rotation.x=-1.89*amount;
    rack.visible=amount>0;
    rack.position.y=-.36*(1-T.MathUtils.smoothstep(amount,.34,1));
  }
  reveal(0);
  // The batched cassette faces share the four quadrants at the top of
  // the print. A ray against the actual face also handles oblique views.
  function slotAt(raycaster){
    if (!rack.visible)return -1;
    const face=raycaster.intersectObject(rack,true)[0];
    if(face?.object.material!==paper)return -1;
    return (face.uv.x<.5?0:1)+(face.uv.y>1-304/1024?0:2);
  }
  return {reveal,labelTapes,slotAt};
}
