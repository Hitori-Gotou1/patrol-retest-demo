import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { print, wash } from './prints.js';

const { sin, cos, PI } = Math;
const clamp = value => Math.min(1, Math.max(0, value));

// Parallels in the gingham double as lines of stitching. The top end of
// the same sheet is turned back, showing its striped cotton lining.
function cotton(c, w, h) {
  c.fillStyle = '#f398ae';
  c.fillRect(0, 0, w, h);
  for (let i=0; i<16; i++) {
    const x = w*i/16, y = h*i/16;
    c.fillStyle = '#fff6ec63';
    c.fillRect(x, 0, w/32, h);
    c.fillRect(0, y, w, h/32);
    c.fillStyle = '#fff9e3a0';
    c.fillRect(x+5, 0, 2, h);
    c.fillRect(0, y+5, w, 2);
  }
  for (let i=0; i<6; i++) for (let j=0; j<5; j++) {
    c.save();
    c.translate((i+.75)*w/6, (j+1.4+i%2*.46)*h/6);
    c.rotate(.7*i+j);
    c.fillStyle = '#fffdef';
    for (let p=0; p<5; p++) {
      c.rotate(PI*2/5);
      c.beginPath();
      c.ellipse(0,9,6,9,0,0,2*PI);
      c.fill();
    }
    c.fillStyle = '#e89743';
    c.beginPath();
    c.arc(0,0,5,0,PI*2);
    c.fill();
    c.restore();
  }
  c.fillStyle = '#fff3e7';
  c.fillRect(0,0,w,h*.15);
  for (const offset of [.015,.023,.124,.131,.14,.968,.98]) {
    c.fillStyle = offset>.9 ? '#ffebdc' : '#e489a3';
    c.fillRect(0,h*offset,w,4);
  }
  c.strokeStyle = '#c26c8270';
  c.lineWidth = 2;
  c.setLineDash([5,3]);
  c.strokeRect(10,10,w-20,h-20);
  const shade = c.createLinearGradient(0,0,0,h);
  for (const [position,opacity] of [[0,.3],[.05,0],[.12,0],[.15,.15],[.16,.3],[.19,0],[.85,0],[1,.2]]) {
    shade.addColorStop(position,`rgba(122,54,74,${opacity})`);
  }
  c.fillStyle = shade;
  c.fillRect(0,0,w,h);
}

// Map a grid to the mattress with a rolled cuff and two hanging edges.
// X is cloth width, V runs from head to foot.
function quilt() {
  const nx = 40, nz = 43;
  // One extra row of vertices all around turns the underside into the
  // mattress. This keeps the cuff closed even from a seated viewpoint.
  const g = new T.PlaneGeometry(1,1,nx+2,nz+2);
  const positions = g.getAttribute('position');
  for (let j=-1; j<=nz+1; j++) for (let i=-1; i<=nx+1; i++) {
    const u = clamp(i/nx), v = clamp(j/nz);
    const side = clamp((u-.8)/.1), foot = clamp((v-.85)/.09);
    const fold = sin(u*8+1)*.022+.01*sin(u*25);
    const cuff = clamp(v/.15);
    const lip = sin(PI*clamp(v/.036));
    const x = -.526+1.001*Math.min(1,u/.8)+.094*sin(side*PI/2);
    const z = -.345+1.295*Math.min(1,v/.85)+.102*sin(foot*PI/2);
    const crease = .016*sin(u*13+v*8)+.012*cos(v*10-u*4)+.008*cos(u*28-v*9);
    const droop = .09*(1-cos(side*PI/2))+.13*clamp((u-.9)/.1)
                + .09*(1-cos(foot*PI/2))+.056*clamp((v-.94)/.06);
    const y = .577 - droop + crease + .023*sin(PI*cuff) + .044*Math.sqrt(sin(PI*cuff))
      - .080*(1-clamp(v/.033))*(1-side*.92) - .049*(1-clamp(u/.035))
      + .138*side*foot
      + .012*lip + side*.013*sin(32*v) + foot*.012*cos(27*u);
    const dx = i<0 ? .018 : i>nx ? -.058 : 0;
    const dz = j>nz ? -.06 : j<0 ? .039 : 0;
    let dy=0;
    if(i<0) dy=-.12*(1-foot);
    if(j<0) dy=-.08*(1-side);
    if(i>nx || j>nz) dy=-.019;
    positions.setXYZ((j+1)*(nx+3)+i+1,
      x+.012*side*cos(36*v+side)-.016*foot*side-.031*side*(1-clamp(v/.09))+dx,
      y+dy,
      z+.016*foot*sin(u*28+v*6)+fold*(1-v)*.9-.03*lip-.046*foot*side+dz);
  }
  g.computeVertexNormals();
  return g;
}

export function buildBed() {
  const bed = new T.Group();
  const mat = color => new T.MeshLambertMaterial({color});
  const wood=mat('#d48d63'), maple=mat('#f8c58d'), cream=mat('#fff3df');
  const sand=mat('#eeb881'), cocoa=mat('#663f40'), ink=mat('#382534');
  const pink=mat('#ff7ca6'), seam=mat('#cb6487'), blue=mat('#8dd5e8'), gold=mat('#ffcd50');
  const gingham = new T.MeshLambertMaterial({map:print(1024,1024,cotton), side:T.DoubleSide});
  const contact = new T.MeshBasicMaterial({
    map:print(96,96,wash),color:0x4a2034,transparent:true,opacity:.5,depthWrite:false
  });
  function add(parent,geo,material,x,y,z) {
    const mesh = new T.Mesh(geo,material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  function box(m,x,y,z,w,h,d,r=0,parent=bed) {
    return add(parent,r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function orb(m,x,y,z,a,b,c,parent=bed,n=12) {
    const o = add(parent,new T.SphereGeometry(1,n,Math.max(6,n/2)),m,x,y,z);
    o.scale.set(a,b,c);
    return o;
  }
  function shade(x,z,w,d){
    const s=add(bed,new T.PlaneGeometry(w,d),contact,x,.483,z);
    s.rotation.x=-PI/2;
  }
  // A birch storage frame with flush drawers, routed edges and a slatted back.
  box(wood,0,.174,0,1.051,.236,2.028);
  box(maple,0,.302,0,1.103,.063,2.113,.019);
  for (const sx of [-1,1]) {
    for (const sz of [-1,1]) box(wood,sx*.464,.06,sz*.934,.079,.12,.089,.014);
    box(maple,sx*.514,.583,-1.039,.076,.717,.077,.018);
    orb(wood,sx*.514,.943,-1.039,.049,.049,.049);
  }
  for(let j=-1; j<2; j++) {
    box(maple,.538,.162,j*.669,.042,.19,.658,.013);
    box(wood,.566,.18,j*.669,.022,.027,.146,.009);
  }
  box(maple,0,.168,1.021,1.1,.21,.06,.019);
  for(let i=-4; i<5; i++) box(cream,i*.108,.63,-1.04,.074,.487,.026,.012);
  box(maple,0,.864,-1.04,1.034,.077,.059,.018);
  box(cream,0,.399,0,1.071,.166,2.018,.047);
  add(bed,quilt(),gingham,0,0,0);

  // An overstuffed pillow has a narrower waist at its piping.
  function pillow(m,x,y,z,w,h,d,yaw,pitch) {
    const g=new RoundedBoxGeometry(w,h,d,2,.064);
    const p=g.getAttribute('position');
    for(let i=0;i<p.count;i++) {
      const u=2*p.getX(i)/w,v=2*p.getZ(i)/d;
      const height = p.getY(i);
      p.setY(i,height*(1+.32*(1-u*u)*(1-v*v)) + .009*sin(u*6+v*3));
    }
    const o=add(bed,g,m,x,y,z);
    o.rotation.set(pitch,yaw,0,'YXZ');
    return o;
  }
  shade(0,-.738,1.16,.69);
  pillow(cream,0,.58,-.8,.903,.164,.37,-.024,.17);
  shade(-.284,-.532,.55,.49);
  const bolster=pillow(pink,-.25,.66,-.539,.427,.156,.367,-.2,.81);
  // Three parallel stripes sewn over the face of the pink cushion.
  for(let k=0;k<3;k++){
    const plane=new T.PlaneGeometry(.022,.34,1,16);
    const p=plane.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)-.124+k*.037,z=-p.getY(i);
      const u=x/.2135,v=z/.1835;
      const edge=Math.max(0,Math.abs(z)-.1195);
      const h=.014+Math.sqrt(.064**2-edge**2);
      p.setXYZ(i,x,h*(1+.32*(1-u*u)*(1-v*v))+.009*sin(u*6+v*3)+.003,z);
    }
    plane.computeVertexNormals();
    add(bolster,plane,cream,0,0,0);
  }
  for(const [x,z,m] of [[.097,.012,gold],[.119,-.043,blue]]){
    box(m,x,.106,z,.057,.019,.057,.008,bolster).rotation.y=-.11;
  }

  // A little floppy-eared dog, handmade from differently coloured fabrics.
  const dog = new T.Group();
  dog.position.set(.182,.479,-.508);
  dog.rotation.y=.864;
  bed.add(dog);
  shade(.19,-.495,.57,.43);
  orb(sand,0,.136,0,.121,.146,.1,dog,16);
  orb(cream,0,.131,.041,.098,.135,.087,dog);
  orb(pink,0,.213,.013,.121,.043,.108,dog);
  orb(gold,0,.208,.12,.026,.026,.011,dog);
  const head = new T.Group();
  head.position.set(.006,.338,.012);
  head.rotation.set(-.24,.08,-.11);
  dog.add(head);
  orb(sand,0,0,0,.166,.145,.139,head,20);
  orb(cream,0,-.049,.092,.099,.072,.084,head,16);
  orb(ink,0,-.019,.176,.031,.021,.015,head);
  orb(cream,-.011,-.011,.19,.007,.005,.003,head,8);
  for(const s of [-1,1]) {
    orb(cocoa,s*.151,-.008,0,.057,.128,.069,head,14).rotation.z=s*.39;
    orb(ink,s*.062,.011,.128,.015,.019,.012,head);
    orb(cream,s*.062-.004,.017,.139,.004,.004,.003,head,8);
    orb(pink,s*.092,-.019,.115,.02,.009,.006,head,8).rotation.y=s*.61;
    orb(sand,s*.102,.141,.073,.042,.075,.052,dog).rotation.x=-.38;
    orb(sand,s*.084,.064,.096,.064,.061,.088,dog);
    orb(cream,s*.085,.063,.165,.047,.045,.029,dog);
    orb(seam,s*.085,.058,.193,.018,.014,.005,dog,8);
  }
  return bed;
}
