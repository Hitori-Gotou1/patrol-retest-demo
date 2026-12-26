import * as T from 'three';
import { records } from './recordCatalog.js';
import { batch } from './kit.js';
import { print } from './prints.js';

const tau=Math.PI*2;
const inks=records.map(record=>record.color);

// One atlas for the recessed cloth, the timber, the dial glass, the aluminium
// deck and the stationary reflections in the grooves.
function consolePrint(){
  const cells={};
  const texture=print(1536,1024,c=>{
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const disc=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();};
    function type(s,x,y,size,color){
      c.font='bold '+size+'px monospace';c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y);
    }
    function cell(key,x,y,w,h,colors,draw){
      cells[key]=[x,y,w,h];
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
      const g=c.createLinearGradient(0,0,0,h);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      rect(0,0,w,h,g);draw(w,h);c.restore();
    }
    const dark='#221b31', ivory='#ffe9bb';
    cell('wood',0,0,768,224,['#5e2e35','#c47144','#82402f','#572738'],(w,h)=>{
      for(let i=0;i<h;i++){
        const phase=(i*139)%83;
        rect((i*51)%w-140,i,208+phase*5,1,phase%2?'#ffcc833b':'#3f172533');
      }
      for(let i=0;i<7;i++)rect(0,28*i,768,1,'#381a283b');
      rect(0,0,w,5,'#ffdf9990');
    });
    cell('cloth',0,224,768,544,['#301d2b','#53303a','#251b2a'],(w,h)=>{
      for(const x of [180,588]){
        disc(x,277,168,'#1f1b2c');disc(x,277,136,'#352034');disc(x,277,66,'#121220');
      }
      for(let i=0;i<w;i+=7)rect(i,0,3,h,'#dea77a87');
      for(let i=0;i<h;i+=7)rect(0,i,w,2,'#efc7a467');
      for(let i=0;i<w;i+=14)rect(i,0,1,h,'#fff2bc6b');
      rect(339,436,90,46,ivory);rect(343,440,82,38,dark);type('BS',384,469,28,ivory);
    });
    cell('tuner',0,768,1536,256,['#161323','#4c3a42','#171124'],w=>{
      rect(0,8,w,3,'#cc8f60');rect(0,243,w,4,'#db8d60');
      for(const x of [398,1138]){
        rect(x-143,33,286,188,'#090c1e');rect(x-130,45,260,164,'#ffbb67');
        rect(x-127,57,254,130,'#ffe3a0');
        c.save();c.translate(x,216);
        for(let i=-12;i<=12;i++){
          c.save();c.rotate(i*.064);
          rect(-2,-146,4,i%3?12:24,i>6?'#e74637':dark);
          c.restore();
        }
        c.rotate(x<700?-.25:.32);rect(-2,-135,4,132,'#ad3538');c.restore();
        type('VU',x,178,25,dark);rect(x-22,191,44,18,dark);
      }
      type('B-SIDE',768,96,67,ivory);
      type('S T E R E O   •   4 5',768,131,16,'#ffb58b');
      for(let i=0;i<35;i++)rect(576+11*i,163,7,20,i<29?'#ffd176':'#ff7866');
      for(const x of [119,1417]){
        for(let i=-10;i<=10;i++){
          c.save();c.translate(x,128);c.rotate(i*.245);
          rect(-2,-98,4,i%2?7:13,ivory);c.restore();
        }
      }
    });
    cell('deck',768,0,768,224,['#555168','#242338','#3e394e','#211c2a'],w=>{
      for(let y=0;y<224;y+=3)rect(0,y,w,1,'#ffebe212');
      for(const x of [14,754])for(const y of [9,215])disc(x,y,4,'#dec4b0');
      rect(701,37,9,130,'#161323');
      for(let y=38;y<167;y+=5)rect(715,y,y%10===3?17:8,1,'#ffddac');
      rect(684,93,46,14,'#141426');rect(685,93,44,10,ivory);
      type('45',614,207,15,ivory);
      type('RPM',654,207,11,'#ffb66e');
    });
    cell('vinyl',768,224,544,544,['#131127','#26233b'],()=>{
      c.translate(272,272);
      for(let r=268;r>=90;r-=3){
        c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=r%7?'#454057':'#69546d';c.lineWidth=.95;c.stroke();
      }
      for(const r of [132,165,215,258]){
        c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle='#0a0b1a';c.lineWidth=4;c.stroke();
      }
      for(let i=0;i<2;i++){
        for(const [angle,width,color] of [[.54,.39,'#fce7c52b'],[.97,.08,'#ffeda727'],[-.32,.27,'#69ccff30']]){
          c.beginPath();c.moveTo(0,0);c.arc(0,0,271,angle,angle+width);
          c.fillStyle=color;c.fill();
        }
        c.rotate(Math.PI);
      }
    });
  });
  return {material:new T.MeshBasicMaterial({map:texture}),cells};
}

function recordLabels(){
  const map=print(768,256,c=>{
    inks.forEach((ink,i)=>{
      c.save();c.translate(i*256+128,128);
      c.fillStyle=ink;c.fillRect(-128,-128,256,256);
      c.fillStyle='#2b1934';c.textAlign='center';c.font='900 42px sans-serif';c.fillText('B-SIDE',0,-45);
      c.font='bold 24px monospace';c.fillText('BS • 0'+(i+1),0,69);
      for(let n=-2;n<=2;n++)c.fillRect(-96,n*6,55,3);
      c.fillRect(41,-14,55,28);c.fillStyle=ink;c.fillText('45',68,8);
      c.restore();
    });
  });
  map.repeat.x=1/3;
  return new T.MeshBasicMaterial({map});
}

export function buildTurntable(kit,scene){
  const {fixed,mesh,box,rod,panel,up,turn}=kit;
  const {material,cells}=consolePrint();
  const dark='#191629', wood='#66273a', brass='#db8555', silver='#f5dac2';
  // Model locally facing +Z. The turntable faces east in the store.
  const base=new T.Group(), live=new T.Group();
  for(const part of [base,live]){
    part.position.set(-6.14,0,-1.9);
    part.rotation.y=turn;
  }
  fixed.add(base);
  scene.add(live);
  const slab=(x,y,z,w,h,d,mat)=>box(x,y,z,w,h,d,mat,0,base);
  function skin(key,obj){
    const [x,y,w,h]=cells[key],uv=obj.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(x+2+uv.getX(i)*(w-4))/1536,1-(y+h-2-uv.getY(i)*(h-4))/1024);
    }
  }
  function sheet(key,x,y,z,w,h,flat=false){
    skin(key,panel(x,y,z,w,h,material,0,flat?up:0,base));
  }
  slab(0,.141,0,1.34,.28,.61,dark);
  slab(0,.495,0,1.46,.803,.731,wood);
  slab(0,.908,0,1.519,.084,.79,brass);
  sheet('wood',0,.951,0,1.519,.788,true);
  sheet('wood',0,.908,.396,1.518,.08);
  for(const s of [-1,1]){
    skin('wood',panel(s*.731,.482,0,.732,.77,material,s*turn,0,base));
    sheet('cloth',s*.353,.401,.368,.667,.53);
    for(let i=-3;i<=3;i++)slab(.353*s+i*.093,.402,.374,.013,.547,.015,brass);
  }
  sheet('tuner',0,.768,.368,1.395,.185);
  for(const s of [-1,1]){
    rod(.589*s,.767,.378,.051,.034,silver,base).rotation.x=turn;
    slab(.589*s,.788,.396,.005,.03,.002,dark);
  }

  slab(0,.988,0,1.006,.07,.708,dark);
  sheet('wood',0,.992,.355,.997,.058);
  sheet('deck',0,1.024,0,.992,.692,true);
  // Two small monitor cabinets flank the deck.
  for(const s of [-1,1]){
    const x=.626*s;
    slab(x,1.056,-.03,.218,.209,.59,wood);
    sheet('wood',x,1.162,-.03,.218,.59,true);
    sheet('cloth',x,1.055,.266,.182,.167);
    for(let n=0;n<13;n++)slab(x,1.164,.06-.024*n,.153,.004,.007,dark);
  }
  const discX=-.071;
  const cylinder=(r,h,y,mat)=>mesh(base,new T.CylinderGeometry(r,r,h,72),mat,discX,y,0);
  cylinder(.318,.023,1.038,dark);
  cylinder(.313,.016,1.055,silver);
  cylinder(.301,.009,1.067,dark);
  const film=mesh(base,new T.CircleGeometry(.3,80),material,discX,1.072,0);
  film.rotation.x=up;
  skin('vinyl',film);
  cylinder(.009,.029,1.086,silver);
  const label=recordLabels();
  const centre=mesh(live,new T.CircleGeometry(.096,48),label,discX,1.074,0);
  centre.rotation.x=up;
  const lamp=kit.lit(inks[0]);
  box(-.423,1.039,.25,.077,.012,.04,lamp,0,live);
  for(const z of [-.262,-.167,.25])slab(-.423,1.029,z,.09,.01,.055,silver);
  slab(.328,1.057,.13,.026,.066,.034,dark);
  rod(.326,1.067,-.206,.062,.086,dark,base);
  rod(.326,1.112,-.206,.052,.012,brass,base);

  // Pivot around the bearing. At rest the cartridge is above the armrest;
  // the tip clears the rim before it descends onto the outer groove.
  const arm=new T.Group();
  box(0,0,.177,.018,.016,.414,silver,0,arm);
  rod(0,0,-.059,.031,.071,dark,arm).rotation.x=turn;
  rod(0,.005,-.086,.033,.012,silver,arm).rotation.x=turn;
  rod(0,0,0,.036,.048,silver,arm);
  box(0,-.011,.389,.044,.028,.068,dark,0,arm);
  box(.033,0,.385,.077,.008,.009,silver,0,arm);
  box(0,-.029,.408,.036,.013,.032,'#fe5776',0,arm);
  box(0,-.038,.407,.005,.009,.007,silver,0,arm);
  batch(arm);
  arm.position.set(.326,1.115,-.206);
  arm.rotation.order='YXZ';
  live.add(arm);

  let last=-1;
  function set(index,progress){
    const p=T.MathUtils.clamp(progress,0,1);
    if(index!==last){
      label.map.offset.x=index/3;
      lamp.color.set(inks[index]);
      last=index;
    }
    // A 45 rpm single completes exactly three rotations in four seconds.
    centre.rotation.z=-3*tau*p;
    const swing=T.MathUtils.smoothstep(p,0,.09)*(1-T.MathUtils.smoothstep(p,.91,1));
    arm.rotation.y=-(.54+.33*p)*swing;
    arm.rotation.x=-.096*(1-T.MathUtils.smoothstep(p,.086,.12)*(1-T.MathUtils.smoothstep(p,.88,.914)));
  }
  set(0,0);
  // Allow for the counterweight swinging up to 5 cm past its resting box.
  return {set,bounds:new T.Box3().setFromObject(live).expandByScalar(.06)};
}
