import * as T from 'three';
import { batch, createKit } from './kit.js';
import { seeded } from './coastSky.js';
import { print } from './prints.js';
import { letter, enamel } from './coastArt.js';

const ink='#17283e',sea='#1c6572',gold='#e9a453',ivory='#ffe7bd',red='#c83a32',oak='#a04e28',dark='#572f2a';
const tau=2*Math.PI;
function boards(c,w,h){
  const random=seeded(145);
  c.fillStyle='#582d30';c.fillRect(0,0,w,h);
  for(let i=0;i<18;i++){
    const u=i*w/18;
    c.fillStyle=['#ac603f','#c77854','#b76645','#d48554'][i%4];
    c.fillRect(u+1,0,w/18-2,h);
    c.fillStyle='#ffe89888';c.fillRect(u+1,0,1.6,h);
    for(let j=0;j<63;j++){
      c.fillStyle=j%3?'#4e212119':'#ffe59724';
      c.fillRect(u+3+random()*49,random()*h,random()*2+1,random()*328+3);
    }
    for(let j=0;j<4;j++){
      const v=j*h/4+h/4*(i%3)/3;
      c.fillStyle='#6c3334';c.fillRect(u,v,w/18,2.2);
      for(const off of [8,47])c.fillRect(u+off,v+7,3,3);
    }
  }
  const gradient=c.createLinearGradient(0,0,w,0);
  for(const [p,col] of [[0,'#151628aa'],[.26,'#c6472900'],[.66,'#ffe49809'],[1,'#11172077']])gradient.addColorStop(p,col);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  c.fillStyle='#20233955';c.fillRect(146,1020,732,575);
}
function compass(c,w,h){
  c.translate(w/2,h/2);
  c.fillStyle=ink;c.fillRect(-w/2,-h/2,w,h);
  for(let i=0;i<64;i++){
    c.fillStyle=i%16?'#ffd794':'#ff7567';c.fillRect(-2,-236,4,i%4?13:26);
    c.rotate(tau/64);
  }
  for(const label of ['N','E','S','W']){
    letter(c,label,0,-151,50,label==='N'?'#ff7666':ivory,'serif');
    for(const x of [1,-1]){
      c.beginPath();c.lineTo(0,-149);c.lineTo(27*x,-27);c.lineTo(0,0);
      c.fillStyle=x>0?gold:ivory;c.fill();
    }
    c.rotate(tau/4);
  }
}
function chart(c,w,h){
  c.fillStyle='#ffe2a8';c.fillRect(0,0,w,h);
  c.fillStyle='#2a757932';
  for(let x=16;x<w;x+=38)c.fillRect(x,0,2,h);
  for(let y=12;y<h;y+=38)c.fillRect(0,y,w,2);
  c.lineWidth=5;c.strokeStyle=sea;c.strokeRect(12,12,w-24,h-24);
  const land=new Path2D('M20 273Q127 221 174 334T438 442L551 504H20ZM790 20L735 151 826 220 883 143 1002 192V20Z');
  c.fillStyle='#7caba1';c.fill(land);c.stroke(land);
  c.strokeStyle=red;c.setLineDash([12,9]);
  c.stroke(new Path2D('M215 296Q226 120 427 268T744 194'));
  c.fillStyle=red;
  for(const [x,y,name] of [[215,296,'白灯塔'],[429,269,'石 门'],[744,197,'鲸见湾']]){
    c.beginPath();c.arc(x,y,12,0,tau);c.fill();
    letter(c,name,x,y+59,32,ink,'serif');
  }
  letter(c,'星  砂  丸    /    航  海  图',269,94,41,ink,'serif');
  letter(c,'H O S H I Z U N A     •     0 6',269,141,21,red,'monospace');
  c.save();c.translate(876,375);c.scale(.185,.185);c.beginPath();c.arc(0,0,256,0,tau);c.clip();
  c.translate(-256,-256);compass(c,512,512);c.restore();
}
function instruments(k){
  const {box,mesh,rod,turn,up,panel,fixed,lit}=k;
  const helm=new T.Group(),dial=enamel(512,512,compass),bulb=lit('#ffda87');
  const rim=(r,t,paint,z)=>mesh(helm,new T.TorusGeometry(r,t,10,56),paint,0,0,z);
  for(let i=0;i<8;i++){
    const a=i*tau/8,x=Math.sin(a),y=Math.cos(a);
    const axis=new T.Group();helm.add(axis);axis.rotation.z=-a;
    rod(0,.206,0,.023,.323,oak,axis);
    for(const h of [.119,.3,.417])rod(0,h,0,.03,.024,gold,axis);
    rod(0,.46,0,.029,.109,dark,axis);
    mesh(helm,new T.SphereGeometry(.039,12,9),oak,x*.507,y*.507,0);
    mesh(helm,new T.SphereGeometry(.014,10,8),gold,x*.36,y*.36,.046);
  }
  rim(.36,.049,oak,0);rim(.36,.009,gold,.046);rim(.095,.021,gold,.074);
  rod(0,0,-.089,.109,.332,dark,helm).rotation.x=turn;
  rod(0,0,.096,.065,.022,gold,helm).rotation.x=turn;
  const rose=enamel(192,192,(c,w,h)=>{
    c.fillStyle=ink;c.fillRect(0,0,w,h);c.translate(w/2,h/2);
    c.strokeStyle=gold;c.lineWidth=5;
    c.beginPath();c.arc(0,0,85,0,tau);c.stroke();
    for(let j=0;j<8;j++){
      for(const side of [-1,1]){
        c.fillStyle=side<0?ivory:gold;
        c.beginPath();c.lineTo(0,0);c.lineTo(0,j%2?-53:-79);c.lineTo(side*14,-14);c.fill();
      }
      c.rotate(tau/8);
    }
  });
  mesh(helm,new T.CircleGeometry(.06,36),rose,0,0,.108);
  batch(helm);
  helm.position.set(0,1.017,1.449);helm.rotation.x=-.15;
  box(0,.394,1.017,1.325,.797,.69,sea);
  box(0,.949,1.018,1.387,.324,.715,dark);
  box(0,1.128,1.018,1.427,.059,.742,oak);
  for(const x of [-.61,.61]){
    box(x,.427,1.363,.046,.831,.055,gold);
    for(const y of [.1,.469,.78])mesh(fixed,new T.SphereGeometry(.018,12,6),ink,x,y,1.395);
  }
  for(const [r,h,y,col] of [[.194,.067,1.175,ink],[.178,.062,1.235,gold],[.167,.018,1.27,dark]]){
    rod(-.465,y,.919,r,h,col);
  }
  const face=mesh(fixed,new T.CircleGeometry(.154,48),dial,-.465,1.281,.919);face.rotation.x=up;
  box(.468,1.202,1.034,.312,.102,.447,ink);
  for(let i=0;i<2;i++){
    rod(.409+i*.119,1.332,1.027,.014,.244,gold).rotation.x=.31;
    mesh(fixed,new T.SphereGeometry(.053,16,9),i?ink:red,.409+i*.119,1.451,1.065);
  }
  for(let j=0;j<4;j++)box(-.272+j*.185,.965,1.381,.101,.041,.025,j%2?bulb:red);
  const plaque=enamel(672,136,(c,w,h)=>{
    c.fillStyle=ink;c.fillRect(0,0,w,h);letter(c,'星  砂  丸    /    HOSHIZUNA',w/2,90,44,ivory,'serif');
  });
  // Face the nameplate out onto the deck, clear of the turning spokes.
  panel(0,.551,.662,.968,.198,plaque,Math.PI);
  k.shadow(0,0,1,2.614,1.676);
  return helm;
}
function cabin(k){
  const {box,panel,rod,mesh,lit,fixed,glow,up}=k;
  const bulb=lit('#ffdb8a');
  // The roof overhangs both open side walkways.
  box(0,2.517,2.088,3.989,.133,4.6,red);
  box(0,2.43,2.088,4.009,.051,4.611,ivory);
  box(0,2.378,2.088,3.905,.077,4.52,dark);
  for(let j=0;j<18;j++)box(0,2.318,j*.247,3.287,.043,.242,oak);
  for(const side of [-1,1]){
    const x=side*.632;
    box(x,2.274,1.46,.954,.064,.26,dark);
    box(x,2.217,1.46,.877,.063,.198,bulb);
    for(let i=-3;i<=3;i++)box(x+i*.124,2.237,1.46,.018,.121,.228,gold);
    for(const z of [.657,2.221,3.489])box(x,2.276,z,1.289,.053,.089,dark);
  }
  for(const x of [-1.645,1.645]){
    box(x,.497,2.138,.128,.994,3.812,ivory);
    box(x,.198,2.138,.156,.347,3.817,sea);
    for(const z of [.231,1.938,3.994])box(x,1.623,z,.119,1.42,.113,ink);
    for(const y of [.967,2.193])box(x,y,2.129,.189,.118,3.917,dark);
    box(x,1.025,2.129,.201,.031,3.914,gold);
    box(x*.91,.415,.331,.3,.822,.234,sea);
    box(x*.91,.849,.331,.32,.099,.281,oak);
    // Handrails on both sides of the cabin entrance.
    box(x*.845,1.032,.271,.048,.381,.054,gold);
    box(x*.91,1.142,.271,.297,.063,.054,gold);
  }
  box(0,2.223,.229,3.264,.167,.137,ink);
  box(0,2.117,.229,3.264,.036,.121,gold);
  box(0,1.136,4.05,3.37,2.272,.162,sea);
  for(let j=-6;j<=6;j++)box(.251*j,1.152,3.95,.247,2.242,.06,j%2?'#267777':'#247072');
  box(0,1.226,3.886,1.982,1.097,.068,oak);
  box(0,1.226,3.843,1.926,1.044,.035,gold);
  panel(0,1.226,3.817,1.862,.962,enamel(1024,528,chart),Math.PI);
  const plate=enamel(808,150,(c,w,h)=>{
    c.fillStyle=ink;c.fillRect(0,0,w,h);letter(c,'星　 砂　 丸',w/2,111,90,ivory,'serif');
  });
  panel(0,1.423,4.138,1.527,.283,plate);
  for(const x of [-1.307,1.307]){
    const z=.289;
    rod(x,1.773,z,.011,.64,gold);
    rod(x,1.538,z,.094,.328,bulb);
    for(const y of [1.368,1.711])rod(x,y,z,.119,.054,ink);
    for(let j=0;j<6;j++)rod(x+Math.sin(j*tau/6)*.098,1.539,z+Math.cos(j*tau/6)*.098,.008,.341,gold);
    const aura=glow('#ff9c50',.47);
    panel(x,1.57,z+.126,1.177,1.173,aura);
    panel(x,1.57,z-.126,1.177,1.173,aura,Math.PI);
    panel(x,.006,z,1.912,1.814,aura,0,up);
    mesh(fixed,new T.TorusGeometry(.288,.061,9,40),red,x,1.392,3.821);
    for(const off of [-.296,.296]){
      box(x+off,1.391,3.826,.117,.103,.128,ivory);
      box(x,1.39+off,3.826,.103,.117,.128,ivory);
    }
  }
}
function bellStand(k){
  const {box,rod,mesh,fixed,lit}=k;
  const x=-1.09,z=-3.71;
  rod(x, .09,z,.205,.176,ink);rod(x,.84,z,.084,1.549,oak);
  for(const y of [.194,.89,1.617])rod(x,y,z,.115,.087,gold);
  box(x,1.76,z+.113,.095,.063,.393,ink);
  const bell=new T.Group();
  const profile=[[0,-.074],[.036,-.074],[.049,-.133],[.131,-.159],[.158,-.35],[.202,-.432],[.224,-.452],[.231,-.479],[.201,-.478],[.158,-.417],[.091,-.22],[0,-.207]];
  mesh(bell,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),36),gold,0,0,0);
  rod(0,-.315,0,.011,.625,ink,bell);
  rod(0,-.597,0,.019,.159,ivory,bell);
  for(const [y,r] of [[-.48,.047],[-.697,.04]])mesh(bell,new T.SphereGeometry(r,14,7),y<-.6?red:dark,0,y,0);
  for(const [y,r] of [[-.29,.155],[-.402,.191]])mesh(bell,new T.TorusGeometry(r,.01,6,36),lit('#ffdd82'),0,y,0).rotation.x=k.turn;
  batch(bell);
  bell.position.set(x,1.763,z+.264);
  k.shadow(x,0,z,.849,.671);
  return bell;
}
const rim=[[-6.81,.09],[-6.09,1.136],[-5.185,1.85],[-3.31,2.351],[-.88,2.433],[1.614,2.433],[4.232,2.41],[5.327,2.33],[5.991,1.709]];
function timber(k){
  const {rod,mesh,fixed,box,cable,up}=k;
  const points=[...rim.map(([z,w])=>[-w,z]),...rim.map(([z,w])=>[w,z]).reverse()];
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  const wood=print(1024,2048,boards);
  wood.repeat.set(1/4.9,1/12.9);wood.offset.set(.5,.47);
  const deck=mesh(fixed,new T.ShapeGeometry(shape),new T.MeshLambertMaterial({map:wood}),0,0,0);
  deck.rotation.x=up;
  mesh(fixed,new T.ExtrudeGeometry(shape,{depth:1.82,bevelEnabled:false}),sea,0,-.023,0).rotation.x=up;
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],[u,v]=points[(i+1)%points.length];
    const width=Math.hypot(u-x,v-z),angle=Math.atan2(z-v,u-x);
    const plank=(y,h,d,col)=>box((x+u)/2,y,(z+v)/2,width+.03,h,d,col,angle);
    plank(.16,.354,.154,ivory);plank(.336,.083,.169,red);plank(.069,.132,.168,sea);
    // Include the short section linking the two bow posts.
    plank(.971,.052,.061,gold);
    const count=Math.ceil(width/1.66);
    for(let j=0;j<count;j++){
      const px=x+(u-x)*j/count,pz=z+(v-z)*j/count;
      rod(px,.631,pz,.031,.72,ink);
      rod(px,.373,pz,.055,.11,gold);
      rod(px,.975,pz,.053,.068,ink);
    }
    cable([[x,.707,z],[(x+u)/2,width<.25?.702:.574,(z+v)/2],[u,.707,v]],.018,ivory);
  }
  for(const side of [-1,1]){
    const x=side*1.793,z=-2.218;
    k.shadow(x,0,z,1.545,2.016);
    box(x,.237,z,.69,.477,1.272,sea);
    box(x,.492,z,.725,.096,1.306,ivory);
    for(const s of [-1,1]){
      box(x,.34,z+s*.553,.697,.371,.054,ink);
      box(x,.554,z+s*.553,.731,.033,.068,ink);
    }
    for(let i=0;i<8;i++){
      const coil=mesh(fixed,new T.TorusGeometry(.093+i*.017,.021,6,27),gold,x,.594+i*.003,z+.148);
      coil.rotation.x=up;
    }
    // Twin flag lines frame the view without running down the sightline.
    const px=side*1.789;
    rod(px,1.161,-5.04,.031,1.71,ivory);
    rod(px,1.994,-5.04,.061,.136,ink);
    rod(px,2.08,-5.04,.047,.089,k.lit(side<0?'#ff6657':'#65ffe8'));
    const path=new T.CatmullRomCurve3([[px,1.904,-5.04],[side*1.979,1.864,-2.8],[side*1.84,2.5,-.054]].map(a=>new T.Vector3(...a)));
    mesh(fixed,new T.TubeGeometry(path,22,.012,6,false),dark,0,0,0);
    for(let i=0;i<10;i++){
      const a=path.getPoint(.035+i*.096),b=path.getPoint(.11+i*.096);
      const geo=new T.BufferGeometry().setFromPoints([a,b,a.clone().lerp(b,.5).add(new T.Vector3(-side*.128,-.48,.043))]);
      geo.computeVertexNormals();
      const flag=mesh(fixed,geo,[red,'#ffb540',ivory,'#3ee7d7'][(i+side+1)%4],0,0,0);
      flag.material.side=T.DoubleSide;
    }
  }
  for(const s of [-1,1]){
    const x=s*1.55;
    for(let j=0;j<2;j++){
      const y=.176+j*.333;
      box(x,y,5.58,.817,.306,.568,j?red:sea);
      box(x,y+.141,5.58,.842,.056,.597,ivory);
      box(x,y,5.283,.144,.081,.023,ink);
    }
  }
}
export function buildDeck(scene){
  const kit=createKit();
  timber(kit);cabin(kit);
  const helm=instruments(kit),bell=bellStand(kit);
  kit.bake();scene.add(kit.fixed,helm,bell);
  return (speed,distance,show)=>{
    helm.rotation.z=.77*speed*Math.sin(distance*.137);
    bell.rotation.x=-.61*Math.sin(show*47)*Math.exp(-show*8);
  };
}
