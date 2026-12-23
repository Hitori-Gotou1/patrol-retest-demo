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

function paper(c,w,h,notes){
  const ink='#4e2947', berry='#bd3158';
  c.fillStyle='#fff1d5';c.fillRect(0,0,w,h);
  const fold=c.createLinearGradient(220,0,296,0);
  fold.addColorStop(0,'#e49f6f00');fold.addColorStop(.5,'#9158559e');fold.addColorStop(1,'#e49f6f00');
  c.fillStyle=fold;c.fillRect(220,0,76,h);
  c.fillStyle='#a77061';c.fillRect(254,0,4,h);
  c.fillStyle='#ffd091';c.fillRect(14,47,202,26);
  c.fillStyle=berry;c.font='900 37px sans-serif';c.fillText('練習ノート',19,59);
  c.font='italic 900 35px sans-serif';c.fillText('♩ 120',279,60);
  c.font='bold 30px sans-serif';c.fillText('4/4',431,60);
  c.lineCap='round';
  c.textAlign='center';
  // One bar on each page. Concert pitch on a treble staff, with each
  // diatonic step moving half a line. Beats without a note get a rest.
  const heights=[0,236,216,196,156,136];  // G4, A4, B4, D5, E5
  for(const x of [18,274]){
    for(let i=0;i<5;i++){
      const y=116+i*40;
      c.strokeStyle='#845969';c.lineWidth=3;c.beginPath();
      c.moveTo(x,y);c.quadraticCurveTo(x+111,y+i-4,x+220,y+2-i);c.stroke();
    }
  }
  notes.forEach((n,i)=>{
    const x=47+i*54+(i<4?0:40), y=heights[n];
    if(n){
      const stem=n<3?1:-1;
      c.strokeStyle=ink;c.lineWidth=6;
      c.beginPath();c.moveTo(x+15*stem,y);c.lineTo(x+17*stem,y-76*stem);c.stroke();
      c.fillStyle='#ffad65';c.beginPath();c.ellipse(x,y,26,21,-.34,0,Math.PI*2);c.fill();
      c.fillStyle=ink;c.beginPath();c.ellipse(x,y,20,15,-.34,0,Math.PI*2);c.fill();
    }else{
      c.strokeStyle=ink;c.lineWidth=8;
      c.beginPath();c.moveTo(x-9,145);c.lineTo(x+11,174);c.lineTo(x-8,195);
      c.lineTo(x+12,216);c.quadraticCurveTo(x-21,208,x-5,238);c.stroke();
    }
    c.fillStyle=berry;c.font='italic 900 38px sans-serif';
    c.fillText('–GABDE'[n],x,353);
  });
}

export function decorate(kit,score) {
  const { fixed, panel, rod, box, mesh, up, turn, shadow, cable }=kit;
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
  plant(2.51,.594,2.32,1.22);
  // A narrow chest, record sleeves and vinyl on the wall by the exit.
  box(2.1,.298,2.44,1.4,.577,.594,wood);
  for(let i=0;i<2;i++) {
    box(2.1,.18+i*.26,2.14,1.36,.24,.03,'#f8d2a1');
    box(2.1,.19+i*.26,2.11,.16,.04,.052,brown);
    const disc=rod(1.84+.5*i,1.64+i*.29,2.742,.31,.046,ink);
    disc.rotation.x=turn;
    rod(disc.position.x,disc.position.y,2.71,.113,.03,colors[i]).rotation.x=turn;
    rod(disc.position.x,disc.position.y,2.69,.017,.016,cream).rotation.x=turn;
  }
  for(let i=0;i<7;i++)box(1.54+i*.049,.773,2.43,.044,.372,.4,colors[i%6]);
  // Diary, pencils and a tea mug on the low table.
  const [tx,tz]=[-.75,.64];
  shadow(tx,.012,tz,1.83,1.26);
  for(const dx of [-.443,.443])for(const dz of [-.28,.28])box(tx+dx,.19,tz+dz,.07,.38,.07,wood);
  box(tx,.366,tz,1.12,.07,.73,'#dd9b6a');
  box(tx,.402,tz,1.12,.014,.73,'#f9d099');
  // Layer the pages over a bound cover, with two index tabs at the top.
  box(tx,.414,tz,.544,.01,.405,brown,-.14);
  box(tx,.429,tz,.525,.02,.389,cream,-.14);
  panel(tx,.44,tz,.525,.389,new T.MeshLambertMaterial({map:score(512,384,paper)}),-.14,up);
  box(tx+.13,.431,tz-.187,.062,.003,.051,'#72adba',-.14);
  box(tx+.204,.428,tz-.177,.062,.003,.051,peach,-.14);
  // Cedar pencil, turned so the nib points at the notebook.
  const pencil=new T.Group();
  fixed.add(pencil);pencil.position.set(tx+.348,.421,tz);pencil.rotation.y=.18;
  box(0,0,0,.019,.018,.244,ink,0,pencil);
  box(0,.01,0,.007,.002,.237,'#ffc968',0,pencil);
  box(0,0,.132,.021,.02,.024,'#72adba',0,pencil);
  box(0,0,.156,.019,.018,.024,peach,0,pencil);
  mesh(pencil,new T.ConeGeometry(.013,.041,8),wood,0,0,-.142).rotation.x=up;
  mesh(pencil,new T.ConeGeometry(.003,.01,8),ink,0,0,-.161).rotation.x=up;
  const mug=tx-.391;
  rod(mug,.485,.46,.072,.154,peach);
  rod(mug,.564,.46,.061,.004,brown);
  mesh(fixed,new T.TorusGeometry(.046,.012,7,18),peach,mug-.071,.484,.46);
  // A taped snapshot board next to the door.
  box(-1.13,1.63,2.71,1.55,1.03,.066,wood);
  box(-1.13,1.63,2.663,1.48,.958,.03,'#dca47a');
  for (let j=0;j<2;j++) {
    cable([[-1.86,1.67+.43*j,2.6],[-1.1,1.55+.43*j,2.57],[-.41,1.67+.43*j,2.6]],.007,brown);
    for(let i=0;i<4;i++) {
      const x=-1.64+i*.34, y=1.376+j*.43+Math.abs(i-1.5)*.044;
      const rot=Math.sin(i*2+j)*.13;
      box(x,y,2.55,.26,.306,.01,cream).rotation.z=rot;
      if((i+j)%2){
        panel(x,y+.019,2.54,.224,.216,j?venue:poster,Math.PI).rotateZ(-rot);
      }else{
        box(x,y+.015,2.54,.216,.221,.006,colors[(j*2+i)%6]).rotation.z=rot;
        for(let n=0;n<4;n++)box(x,y+.058-n*.034,2.527,.142-n*.013,.006,.007,ink).rotation.z=rot;
      }
      box(x,y+.162,2.52,.03,.079,.03,brown);
    }
  }
}
