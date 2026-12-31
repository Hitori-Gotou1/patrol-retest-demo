import * as T from 'three';
import { createKit } from './kit.js';
import { enamel, letter, routeMark } from './coastArt.js';
import { print } from './prints.js';
import { depthAt, platform, doors, range } from './diveLayout.js';

const {PI,cos,sin}=Math,tau=2*PI;
const iron='#17344a',ink='#101d30',steel='#427082',gold='#f1a957',pearl='#fff0ca',orange='#db553b';
function manometer(c,w,h){
  c.translate(w/2,h/2);
  c.fillStyle=pearl;c.fillRect(-w/2,-h/2,w,h);
  for(let i=0;i<=60;i++){
    const a=(i/60-.5)*PI*1.52;
    c.save();c.rotate(a);
    c.fillStyle=i>54?'#ce4937':ink;
    c.fillRect(-2,-.466*w,i%5?3:6,i%5?13:26);
    if(i%10===0){
      c.translate(0,-w*.34);c.rotate(-a);
      letter(c,String(i*2),0,12,44,ink,'monospace');
    }
    c.restore();
  }
  letter(c,'深 度',0,-69,38);letter(c,'M',0,115,40);
}
function sonar(c,w,h){
  c.fillStyle='#03212e';c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  c.strokeStyle='#387976';c.lineWidth=3;
  for(let i=1;i<6;i++){
    c.beginPath();c.arc(0,0,i*47,0,tau);c.stroke();
  }
  for(let j=0;j<16;j++){
    c.beginPath();c.moveTo(0,0);c.lineTo(0,250);c.stroke();c.rotate(tau/16);
  }
  c.fillStyle='#7affb2';c.shadowBlur=22;c.shadowColor='#00ffc2';
  for(const [x,y,r] of [[-153,53,9],[81,-122,8],[35,-102,6],[-67,-48,13],[104,120,6]]){
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  letter(c,'E C H O',0,183,24,'#c3ffd3','monospace');
}
function plaque(text,background=ink){
  return enamel(560,115,(c,w,h)=>{
    c.fillStyle=background;c.fillRect(0,0,w,h);
    c.strokeStyle=gold;c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
    letter(c,text,w/2,82,59,pearl,'serif');
  });
}
function hullTexture(c,w,h){
  const gradient=c.createLinearGradient(0,0,0,h);
  for(const [t,v] of [[0,'#132739'],[.18,'#446274'],[.61,'#225166'],[.84,'#30586b'],[1,'#152e46']])gradient.addColorStop(t,v);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let j=0;j<5;j++){
    c.fillStyle='#162735';c.fillRect(j*w/4,0,7,h);
    c.fillStyle='#60849a';c.fillRect(j*w/4+8,0,4,h);
    for(let i=0;i<9;i++)for(const s of [-1,1]){
      const x=j*w/4+s*24,y=i*h/8;
      c.fillStyle='#122331';c.beginPath();c.arc(x,y,9,0,tau);c.fill();
      c.fillStyle='#7796a5';c.beginPath();c.arc(x,y-3,7,0,tau);c.fill();
    }
  }
  for(let i=0;i<15;i++){
    c.fillStyle='rgba(225,187,114,.8)';
    c.beginPath();c.moveTo(i*72,758);c.lineTo(i*72+40,758);c.lineTo(i*72+12,801);c.lineTo(i*72-28,801);c.fill();
  }
}
export function cabin(scene){
  const k=createKit(),{box,mesh,fixed,rod,panel,cable,lit,glow,up,turn}=k;
  const shell=new T.MeshLambertMaterial({map:print(1024,1024,hullTexture)});
  const lamp=lit('#ffe699'),mint=lit('#63ffe6'),red=lit('#ff6a46');
  const torus=(x,y,z,r,d,col,ry=0)=>{mesh(fixed,new T.TorusGeometry(r,d,8,64),col,x,y,z).rotation.y=ry;};
  const circle=(x,y,z,r,col,ry=0)=>panelDisc(fixed,x,y,z,r,col,ry);
  function panelDisc(group,x,y,z,r,col,ry){
    const obj=mesh(group,new T.CircleGeometry(r,56),col,x,y,z);
    obj.rotation.y=ry;return obj;
  }
  const bolt=new T.CylinderGeometry(.045,.045,.044,6);
  function flange(x,y,z,r,ry,n){
    for(const [d,dr,col] of [[.1,.108,ink],[.086,.064,gold],[.178,.022,steel],[-.011,.027,iron],[-.042,.015,mint]]){
      torus(x,y,z,r+d,dr,col,ry);
    }
    for(let i=0;i<n;i++){
      const a=i/n*tau,v=(r+.089)*cos(a),u=(r+.089)*sin(a);
      mesh(fixed,bolt,ink,x+v*cos(ry)+.16*sin(ry),y+u,z-v*sin(ry)+.16*cos(ry)).rotation.set(turn,ry,0,'YXZ');
    }
  }
  function bulkhead(x,y,z,w,h,r,ry,n){
    const shape=new T.Shape();
    shape.moveTo(-w/2,-h/2);shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);shape.lineTo(-w/2,h/2);
    const well=new T.Path();well.absarc(0,0,r,0,tau,true);shape.holes.push(well);
    const geo=new T.ShapeGeometry(shape,48),{position:p,uv}=geo.attributes;
    for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/h);
    mesh(fixed,geo,shell,x,y,z).rotation.y=ry;
    flange(x,y,z,r,ry,n);
  }
  bulkhead(0,2,-2.84,4.34,4,1.665,0,40);
  panel(0,2,3.54,4.32,4,shell,PI);
  panel(0,4,.35,4.32,6.45,shell,0,turn);
  box(0,-.085,.35,4.32,.17,6.45,ink);
  for(let n=-10;n<=10;n++){
    box(0,.003,.352+n*.303,3.82,.02,.295,n%3?iron:steel);
    for(const s of [-1,1])box(s*.9,.02,.352+n*.303,.033,.018,.296,gold);
  }
  for(const s of [-1,1]){
    const ry=-s*turn,x=s*2.13;
    bulkhead(x,1.92,.35,6.45,4.18,.848,ry,20);
    for(const z of [-2.41,-1.24,1.83,3.12]){
      box(s*2,1.9,z,.236,4,.126,ink);
      box(s*1.87,1.9,z,.043,4,.05,gold);
      box(s*1.73,3.59,z,.36,.14,.29,steel).rotation.z=s*.83;
    }
    for(const y of [.34,.64,3.34,3.61]){
      const color=y===.64||y===3.61?gold:iron;
      rod(s*1.917,y,.35,.071,6.03,color).rotation.x=turn;
      for(let j=0;j<7;j++)rod(s*1.917,y,3.02-j*.88,.092,.075,ink).rotation.x=turn;
    }
    cable([[s*1.94,.33,-2.31],[s*1.94,2.95,-2.31],[s*1.84,3.36,-2.49],[s*1.22,3.82,-2.55],[s*.52,4.012,-2.55]],.059,orange);
    for(let j=0;j<3;j++){
      const z=-1.74+j*2.05;
      box(s*1.49,3.88,z,.34,.225,1.52,ink);
      box(s*1.49,3.747,z,.215,.064,1.24,lamp);
      box(s*1.884,.36,z,.136,.46,1.8,iron);
      box(s*1.807,.36,z,.024,.047,1.72,mint);
    }
    for(let j=0;j<7;j++)box(s*1.61,2.957+j*.086,-2.78,.621,.047,.09,ink);
    for(const z of [-2.5,3.17]){
      rod(s*1.76,2.25,z,.052,.664,lamp);
      for(const a of [-1,1])rod(s*1.76,2.25+a*.36,z,.085,.086,steel);
      panel(s*1.76,2.25,z+.16,.76,1.79,glow('#ff983b',.45));
    }
  }
  // A recessed wheel and pressure seal on the aft hatch.
  circle(0,1.47,3.492,1.121,iron,PI);
  flange(0,1.47,3.459,1.07,PI,24);
  torus(0,1.47,3.23,.47,.057,orange);
  for(let i=0;i<3;i++)box(0,1.47,3.255,.925,.049,.062,gold).rotation.z=i*PI/3;
  circle(0,1.47,3.183,.128,mint,PI);
  panel(0,2.963,3.43,2.01,.397,plaque('返回海底回廊'),PI);
  for(const s of [-1,1]){
    box(1.61*s,1.1,3.29,.594,1.86,.41,ink);
    for(let j=0;j<9;j++)box(1.61*s,.37+.202*j,3.048,.49,.091,.053,steel);
  }
  // Starboard light breaker is next to the porthole at arm's reach.
  box(1.96,1.39,1.513,.24,.64,.438,ink);
  box(1.814,1.39,1.513,.07,.5,.356,steel);
  box(1.75,1.44,1.513,.111,.192,.172,lamp);
  panel(1.757,1.23,1.513,.31,.075,plaque('舱 灯'),-turn);

  // The two analogue instruments and the lever have real pivots.
  box(0,.458,-1.807,2.97,.916,.727,iron);
  box(0,.873,-1.81,3.097,.119,.886,steel);
  box(0,.94,-1.827,3.123,.022,.88,gold);
  box(0,.815,-1.395,2.896,.045,.043,mint);
  for(const s of [-1,1]){
    const x=.935*s;
    box(x,.991,-1.81,.754,.43,.436,iron);
    rod(x,1.07,-1.765,.32,.319,ink).rotation.x=turn;
    torus(x,1.07,-1.583,.284,.026,gold);
    circle(x,1.07,-1.566,.26,enamel(512,512,s===1?manometer:sonar));
    box(.39*s,.987,-1.765,.206,.107,.532,ink);
    for(let i=0;i<3;i++){
      rod(.39*s,1.057,-1.612-i*.149,.052,.057,[red,lamp,mint][i]);
      box(.372*s,.548+i*.068,-1.412,.241,.031,.028,i===2?orange:steel);
    }
    for(let j=0;j<5;j++)box(1.241*s,.25+.095*j,-1.425,.244,.043,.066,ink);
    for(let j=0;j<4;j++)box((.77+.105*j)*s,.546,-1.426,.057,.257,.028,j?gold:orange);
  }
  panel(0,.572,-1.422,.532,.114,plaque('萤 火 号'));
  circle(0,.324,-1.42,.14,enamel(256,256,routeMark));
  box(0,.971,-1.749,.485,.086,.56,ink);
  box(0,1.021,-1.749,.253,.02,.54,steel);
  const lever=new T.Group(),needle=new T.Group(),radar=new T.Group();
  lever.position.set(0,1.024,-1.735);
  rod(0,.146,0,.048,.29,gold,lever);
  rod(0,.314,0,.077,.403,orange,lever).rotation.z=turn;
  for(const s of [-1,1])rod(s*.19,.314,0,.081,.052,lamp,lever).rotation.z=turn;
  needle.position.set(.935,1.07,-1.539);
  box(0,.095,0,.012,.251,.009,lit(orange),0,needle);
  radar.position.set(-.935,1.07,-1.539);
  box(0,.113,0,.01,.233,.009,mint,0,radar);
  for(const x of [-.935,.935])circle(x,1.07,-1.526,.024,ink);
  const sweep=new T.MeshBasicMaterial({color:0x45ffb8,transparent:true,opacity:.18,depthWrite:false});
  mesh(radar,new T.CircleGeometry(.243,18,turn,.66),sweep,0,0,-.003);
  k.bake(8);
  scene.add(fixed,needle,radar,lever);
  const amber=new T.PointLight(0xffab52,9,5.65,1.69);
  amber.position.set(-.74,2.87,-.609);scene.add(amber);
  const day=new T.Color(0xffdc99),night=new T.Color(0x51bbdb);
  return (t,dark)=>{
    needle.rotation.z=(.5-depthAt(t)/120)*PI*1.52;
    lever.rotation.x=.61-range(t,0,platform)*1.19+.51*(range(t,platform,doors)-range(t,doors,1));
    radar.rotation.z=-tau*5*t;
    amber.intensity=10.3-8.8*dark;
    lamp.color.lerpColors(day,night,dark);
  };
}
