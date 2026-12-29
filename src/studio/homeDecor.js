import * as T from 'three';
import { print, gig } from './prints.js';

export function boards(c,w,h) {
  let seed=42;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  c.fillStyle='#ad735a'; c.fillRect(0,0,w,h);
  for(let y=0; y<h; y+=48){
    for(let x=-Math.floor(random()*370);x<w;x+=400){
      c.fillStyle='hsl('+(23+random()*6)+' 62% '+(68+random()*9)+'%)';
      c.fillRect(x+1,y+1,399,47);
      c.fillStyle='#fff1df70';c.fillRect(x+1,y+1,399,1);
      for(let i=0;i<45;i++){
        c.fillStyle=i%3?'#773c3012':'#fff9dd50';
        c.fillRect(x+random()*225,y+random()*45,14+random()*165,.5+random());
      }
    }
  }
}

export function carpet(c,w,h){
  c.translate(w/2,h/2);
  const disc=(r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
  };
  disc(506,'#d48b72');disc(501,'#ffe6c3');disc(487,'#e68787');disc(484,'#f8a4a2');
  disc(418,'#ffedd4');disc(412,'#ffb6af');
  for(let i=0;i<48;i++) {
    c.rotate(Math.PI/24);
    c.save();c.translate(0,450);c.rotate(.7854);
    c.fillStyle=i%2?'#ffe8c5':'#be6d7a';
    c.fillRect(-10,-10,20,20);c.restore();
  }
  c.globalCompositeOperation='source-atop';
  for(let j=-512;j<512;j+=4){
    c.fillStyle='#80353815';c.fillRect(j,-512,1,h);
    c.fillStyle='#fff3ed4a';c.fillRect(-512,j,w,1);
  }
}

function gigPrint(c,w,h) {
  c.fillStyle='#395579';c.fillRect(0,0,w,h);
  c.fillStyle='#fac57d';c.beginPath();c.arc(257,353,210,0,Math.PI*2);c.fill();
  c.save();c.translate(211,429);c.rotate(.57);
  c.fillStyle='#ee6d86';
  for(const [x,y,r] of [[0,71,119],[0,-48,92]]){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  c.fillStyle='#392c47';c.fillRect(-21,-383,42,409);c.fillRect(-33,-428,66,100);
  for(let i=-40;i<=40;i+=80)for(let j=0;j<3;j++)c.fillRect(i-6,-420+j*34,13,19);
  c.fillRect(-53,94,106,25);
  c.fillStyle='#fff6d9';c.fillRect(-52,-7,104,27);c.fillRect(-52,48,104,27);
  for(let k=0;k<6;k++)c.fillRect(-16+k*6,-395,2,510);
  c.restore();
  c.fillStyle='#fff6d9';c.font='italic 900 74px sans-serif';c.fillText('SOLO',32,92);
  c.font='900 44px monospace';c.fillText('ONE MORE TAKE',48,688);
  c.font='22px monospace';c.fillText('SIDE A    /    BEDROOM SESSIONS',50,729);
}

export function decorate(kit) {
  const { fixed, panel, rod, box, mesh, up, turn, shadow }=kit;
  const wood='#af7057', brown='#784057', cream='#fff1cf', peach='#ffb6bf', ink='#392c47';
  const colors=[peach,'#72adba',cream,'#ffc968',brown,'#9b768f'];
  const poster=new T.MeshLambertMaterial({map:print(512,768,gigPrint)});
  const venue=new T.MeshLambertMaterial({map:print(512,768,gig)});
  // Ticket stubs and two poster prints above the bed.
  for(const [z,m] of [[-1.64,poster],[-.81,venue]]) {
    const rot=z< -1?.044:-.033;
    panel(-2.872,1.84,z,.68,1.02,m,turn).rotateZ(rot);
    box(-2.85,2.35,z,.01,.08,.18,'#f2bc72').rotation.x=-rot*5;
  }
  // A tall bookcase at the foot of the bed. Groups of matching bindings
  // and contrasting spine labels read even from the opposite wall.
  box(-2.841,.87,1.65,.06,1.74,1.68,wood);
  for(const z of [.82,1.65,2.48])box(-2.6,.86,z,.48,1.71,.048,wood);
  for(let k=0;k<=4;k++){
    const y=.07+.408*k;
    box(-2.6,y,1.65,.5,.045,1.7,'#e1a877');
    if(k===4)break;
    for(let j=0;j<2;j++) {
      const z=.94+j*.83;
      if((k+j)%3===0) {
        box(-2.61,y+.166,z+.31,.426,.275,.71,colors[k]);
        box(-2.39,y+.19,z+.31,.025,.086,.196,cream);
        box(-2.37,y+.19,z+.31,.023,.022,.108,brown);
      } else for(let i=0;i<8;i++){
        const h=.31-.017*((i+k)%4),u=z+i*.085;
        box(-2.644,y+.026+h/2,u,.37,h,.08,colors[(i+j+2*k)%6]);
        box(-2.453,y+h-.035,u,.009,.025,.072,cream);
      }
    }
  }
  // Potted plant and a trail of leaves.
  const plant=(x,y,z,s)=>{
    mesh(fixed,new T.CylinderGeometry(.124*s,.087*s,.19*s,12),cream,x,y+.095*s,z);
    rod(x,y+.189*s,z,.118*s,.019*s,wood);
    for(let k=0;k<11;k++){
      const a=k*2.4, r=k%2?.12:.085;
      const leaf=mesh(fixed,new T.SphereGeometry(1,9,6),k%2?'#66a680':'#427168',
        x+s*r*Math.sin(a),y+s*(.29+k%4*.021),z+s*r*Math.cos(a));
      leaf.scale.set(.058*s,.157*s,.036*s);
      leaf.rotation.set(.57+.13*(k%4),a,0,'YXZ');
    }
  };
  plant(-2.57,1.727,1.12,1.24);
  plant(-1.28,.939,-2.531,.94);
  plant(2.719,.594,2.43,.725);
  // A narrow chest, record sleeves and vinyl on the wall by the exit.
  box(2.1,.298,2.44,1.4,.577,.594,wood);
  for(let i=0;i<2;i++) {
    box(2.1,.18+i*.26,2.14,1.36,.24,.03,'#f8d2a1');
    const y=.19+i*.26;
    box(2.1,y,2.11,.224,.063,.052,brown);
    box(2.1,y,2.08,.172,.029,.018,'#f8b85c');
    for(const x of [1.48,2.72])rod(x,y,2.114,.018,.024,'#ffe492').rotation.x=turn;
    const disc=rod(1.73+.614*i,2.211+i*.218,2.742,.293,.046,ink);
    disc.rotation.x=turn;
    for(const r of [.153,.184,.224,.257,.268])
      mesh(fixed,new T.TorusGeometry(r,.0025,5,48),'#655068',disc.position.x,disc.position.y,2.713);
    rod(disc.position.x,disc.position.y,2.71,.113,.03,colors[i]).rotation.x=turn;
    rod(disc.position.x,disc.position.y,2.69,.017,.016,cream).rotation.x=turn;
  }
  box(2.1,.574,2.43,1.445,.04,.642,'#f5b87c');
  box(2.1,.56,2.104,1.425,.016,.009,'#f9d684');
  shadow(2.075,.59,2.37,1.52,.815);
  panel(2.078,1.375,2.775,2.16,2.44,kit.glow('#f64157',.46),Math.PI);
  panel(2.08,.025,2.08,1.64,.78,kit.glow('#ff534a',.26),0,up);
  for(let i=0;i<3;i++)box(1.439+i*.041,.741,2.43,.037,.299,.39,colors[i]);
}
