import * as T from 'three';
import { createKit } from './kit.js';
import { seeded } from './coastSky.js';
import { enamel, letter } from './coastArt.js';
import { print } from './prints.js';
import { ribs, stations, specimen } from './reefLayout.js';

const shell='#efce9a',metal='#19374c',ink='#0c1f36',brass='#e99b45',blue='#11858c',wood='#874236';
const tau=Math.PI*2;
function hardwood(c,w,h){
  const rnd=seeded(432);
  c.fillStyle='#141725';c.fillRect(0,0,w,h);
  for(let i=0;i<20;i++){
    const x=i*w/20;
    c.fillStyle=['#714044','#874c44','#8b5250','#7c4c4a'][i%4];c.fillRect(x+1,0,w/20-2,h);
    for(let j=0;j<182;j++){
      c.fillStyle=j%2?'#411d282a':'#f1af6a1e';
      c.fillRect(x+2+46*rnd(),h*rnd(),.75+rnd()*2,55+rnd()*259);
    }
    for(let j=0;j<3;j++){
      const y=h*(j+(i%3)/3)/3;
      c.fillStyle=ink;c.fillRect(x,y,w/20,2);
      for(const dx of [7,42])c.fillRect(x+dx,y+8,3,3);
    }
  }
  const shade=c.createLinearGradient(0,0,w,0);
  for(const [at,col] of [[0,'#040c28dc'],[.14,'#0f355044'],[.5,'#86efef18'],[.86,'#0f355044'],[1,'#040c28dc']])shade.addColorStop(at,col);
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.lineWidth=5;c.strokeStyle='#ffdda1';
  for(const x of [115,133,w-115,w-133])c.fillRect(x,0,3,h);
  c.translate(w/2,h*.588);
  for(const r of [165,175,215]){
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  }
  for(let i=0;i<32;i++){
    c.fillStyle=shell;c.fillRect(-3,179,6,i%4?13:28);
    if(i%4===0){
      for(const sign of [-1,1]){
        c.beginPath();c.lineTo(0,0);c.lineTo(0,i%8?116:208);c.lineTo(37*sign,37);
        c.fillStyle=sign===1?shell:'#ce843f';c.fill();
      }
    }
    c.rotate(tau/32);
  }
  c.beginPath();c.arc(0,0,23,0,tau);c.fillStyle=metal;c.fill();
}

function airlock(k,bulb,mint){
  const {mesh,fixed,panel,box,rod,turn}=k;
  box(0,2.06,7.93,6.3,5.4,.36,metal);
  for(let j=-8;j<=8;j++){
    box(j*.355,2.27,7.721,.339,4.64,.084,j%2?blue:'#14808a');
    for(const y of [.38,1.8,3.75])rod(j*.355,y,7.648,.032,.07,brass).rotation.x=turn;
  }
  const disk=(r,z,col)=>mesh(fixed,new T.CircleGeometry(r,56),col,0,1.36,z).rotation.y=Math.PI;
  disk(1.378,7.63,ink);disk(1.281,7.59,shell);disk(1.184,7.58,metal);
  for(const [r,t,z,col] of [[1.311,.073,7.611,brass],[1.19,.021,7.54,mint],[.486,.078,7.47,brass],
    [.425,.024,7.46,ink],[.26,.026,7.374,'#e05231']])mesh(fixed,new T.TorusGeometry(r,t,8,52),col,0,1.36,z);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    rod(1.094*Math.sin(a),1.36+1.094*Math.cos(a),7.542,.044,.086,brass).rotation.x=turn;
    if(i%4===0)box(0,1.36,7.373,.032,.531,.04,brass).rotation.z=a/2;
  }
  rod(0,1.36,7.406,.078,.14,brass).rotation.x=turn;
  for(const sign of [-1,1]){
    box(sign*2.4,1.48,7.61,.23,2.54,.26,ink);
    box(sign*2.4,1.48,7.43,.138,1.865,.113,bulb);
  }
  panel(0,3.104,7.608,2.81,.531,enamel(860,162,(c,w,h)=>{
    c.fillStyle=ink;c.fillRect(0,0,w,h);letter(c,'升 降 舱   ↑   星 砂 丸',w/2,74,55,shell);
    letter(c,'W H A L E   B A Y     /     S U R F A C E',w/2,132,23,'#64f7e4','monospace');
  }),Math.PI);
  box(-1.818,1.44,7.574,.739,1.067,.19,ink);
  panel(-1.818,1.44,7.472,.667,.99,enamel(340,512,(c,w,h)=>{
    c.fillStyle='#ffcf69';c.fillRect(0,0,w,h);
    c.strokeStyle=ink;c.lineWidth=9;c.strokeRect(13,13,w-26,h-26);
    letter(c,'萤火号',w/2,116,84,ink,'serif');
    letter(c,'↓',w/2,329,233,ink);
    letter(c,'海月站',w/2,456,73,ink);
  }),Math.PI);
  box(1.81,1.44,7.574,.554,.996,.19,ink);
  for(const [y,col] of [[1.69,bulb],[1.22,mint]])rod(1.81,y,7.421,.158,.13,col).rotation.x=turn;
}
export function buildTunnel(scene){
  const k=createKit(),{box,rod,mesh,panel,fixed,lit,turn,up}=k;
  const bulb=lit('#ffe29b'),mint=lit('#5bfaed');
  const strip=k.glow('#32f6ff',.45),amber=k.glow('#ff9b29',.48);
  box(0,-.15,0,5.94,.281,15.85,ink);
  const deck=new T.MeshLambertMaterial({map:print(1024,2048,hardwood)});
  panel(0,0,0,5.89,15.84,deck,0,up);

  const arc=(r,t,col,z)=>mesh(fixed,new T.TorusGeometry(r,t,8,56,Math.PI),col,0,1.59,z);
  for(const z of [...ribs,7.57]){
    arc(2.917,.139,metal,z);
    for(const side of [-1,1]){
      arc(2.878,.031,brass,z+side*.113);
      box(side*2.91,.788,z,.254,1.625,.241,metal);
      for(const dz of [-.119,.119])box(side*2.849,.789,z+dz,.045,1.626,.036,brass);
      box(side*2.887,.85,z,.262,.456,.34,ink);
      rod(side*2.864,1.516,z,.114,.609,ink);
      rod(side*2.831,1.537,z,.085,.448,bulb);
      for(const y of [1.289,1.774])rod(side*2.837,y,z,.109,.056,brass);
      panel(side*2.72,1.53,z,1.41,1.41,amber,-side*turn);
    }
    arc(2.78,.013,mint,z);
    for(let i=1;i<=9;i++){
      const a=i*Math.PI/10,x=Math.cos(a),y=Math.sin(a);
      const clip=box(2.886*x,1.59+2.886*y,z,.293,.17,.322,ink);
      clip.rotation.z=a;
      box(2.727*x,1.59+2.727*y,z,.027,.119,.213,i%2?brass:bulb).rotation.z=a;
      for(const s of [1,-1])rod(x*2.893,1.59+y*2.893,z+.171*s,.042,.048,brass).rotation.x=turn;
    }
  }
  for(const side of [-1,1]){
    const x=side*2.797;
    box(x,.188,-.036,.392,.374,15.65,metal);
    box(x,.382,-.036,.431,.058,15.65,brass);
    box(x,.316,-.036,.414,.033,15.65,mint);
    rod(x,.816,0,.065,15.66,wood).rotation.x=turn;
    rod(x,.743,0,.026,15.66,brass).rotation.x=turn;
    box(x*.863,.012,-.03,.044,.02,15.591,bulb);
    box(x*.817,.012,-.03,.034,.02,15.591,brass);
    for(let i=0;i<13;i++){
      const z=-7.726+1.21*i;
      rod(x,.546,z,.046,.521,metal);
      rod(x,.747,z,.066,.117,brass);
      panel(x*.919,.015,z,1.166,3.65,strip,0,up);
      box(x*.861,.018,z,.129,.033,.145,ink);
    }
  }
  box(0,.144,-7.819,5.54,.313,.256,metal);
  box(0,.307,-7.819,5.54,.031,.273,bulb);
  box(0,.764,-7.819,5.616,.067,.097,brass);
  for(let i=-2;i<=2;i++)rod(i*1.16,.54,-7.819,.03,.45,metal);
  airlock(k,bulb,mint);
  // Small exhibits outside the central sightline. The plaque normal points
  // inwards on both sides, so the label can be read from the walkway.
  stations.forEach(([id,x,z,ry],i)=>{
    const plaque=enamel(528,176,(c,w,h)=>{
      c.fillStyle='#0b2437';c.fillRect(0,0,w,h);c.strokeStyle=brass;c.lineWidth=6;c.strokeRect(6,6,w-12,h-12);
      letter(c,'0'+(i+1),84,116,69,'#69efed','monospace');
      letter(c,specimen(id).label,321,98,62,shell,'serif');
      letter(c,'O B S E R V E',321,143,23,'#f4ca88','monospace');
    });
    rod(x,.456,z,.068,.917,brass);
    rod(x,.102,z,.214,.204,ink);
    box(x,.944,z,1.052,.123,.424,ink,ry);
    box(x,1.136,z,.967,.364,.086,brass,ry);
    panel(x+.045*Math.sin(ry),1.136,z+.045*Math.cos(ry),.949,.332,plaque,ry);
    rod(x-.439*Math.cos(ry),1.337,z+.439*Math.sin(ry),.047,.064,mint);
  });
  // Soft, narrow highlights along the laminated glass.
  for(const s of [1,-1]){
    for(const [a,width,opacity] of [[.47,.057,.139],[.51,.009,.16],[1.16,.079,.085],[1.24,.026,.11]]){
      const sheen=new T.MeshBasicMaterial({color:0x92faff,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
      const geo=new T.CylinderGeometry(2.932,2.932,15.43,5,1,true,Math.PI+s*a,width);
      mesh(fixed,geo,sheen,0,1.59,-.105).rotation.x=turn;
    }
  }
  k.bake(9);scene.add(fixed);
}
