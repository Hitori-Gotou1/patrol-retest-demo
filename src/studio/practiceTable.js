import * as T from 'three';
import { createKit } from './kit.js';
import { print } from './prints.js';

function paper(c,w,h,notes){
  c.scale(w/512,h/384);
  const ink='#4e2947', berry='#bd3158';
  c.fillStyle='#fff1d5';c.fillRect(0,0,512,384);
  const fold=c.createLinearGradient(220,0,296,0);
  fold.addColorStop(0,'#e49f6f00');fold.addColorStop(.5,'#9158559e');fold.addColorStop(1,'#e49f6f00');
  c.fillStyle=fold;c.fillRect(220,0,76,384);
  c.fillStyle='#a77061';c.fillRect(254,0,4,384);
  c.fillStyle='#ffd091';c.fillRect(14,47,202,26);
  c.fillStyle=berry;c.font='900 35px serif';c.fillText('练习手记',19,59);
  c.font='italic 900 35px sans-serif';c.fillText('♩ 120',279,60);
  c.font='bold 30px sans-serif';c.fillText('4/4',431,60);
  c.lineCap='round';
  c.strokeStyle='#bb855b77';
  c.lineWidth=1;
  for(const x of [6,263])c.strokeRect(x,6,242,371);
  c.fillStyle='#ce5471';c.font='bold 16px sans-serif';
  c.fillText('★',194,51);
  c.font='bold 12px monospace';c.fillText('HITORI  /  08',20,83);
  c.textAlign='center';
  // One bar on each page. Concert pitch on a treble staff, with each
  // diatonic step moving half a line. Beats without a note get a rest.
  const heights=[0,236,216,196,156,136];  // G4, A4, B4, D5, E5
  for(const x of [18,274]){
    for(let i=0;i<5;i++){
      const y=116+i*40;
      c.strokeStyle='#845969';c.lineWidth=2;c.beginPath();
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

function maple(c,w,h){
  const g=c.createLinearGradient(0,0,w*.24,h);
  for(const [p,col] of [[0,'#e79961'],[.32,'#ffd59c'],[.76,'#eab97e'],[1,'#d79569']])g.addColorStop(p,col);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<235;i++){
    c.lineWidth=.7+1.35*Math.cos(i*9)**2;
    c.strokeStyle=i%3?'#a655351d':'#ffedb652';
    c.beginPath();
    for(let x=0;x<=w;x+=8){
      const y=i*3+3*Math.sin(i*.27+x*.015)+Math.sin(x*.05+i)*.65;
      c.lineTo(x,y+15*Math.exp(-((x-760)**2+(y-175)**2)/9770));
    }
    c.stroke();
  }
  c.strokeStyle='#a3553266';c.lineWidth=2;c.strokeRect(9,9,w-18,h-18);
}

function cocoa(c,w,h){
  c.translate(w/2,h/2);
  c.fillStyle='#713b31';c.fillRect(-w/2,-h/2,w,h);
  for(let i=0;i<316;i++){
    const a=i*2.4,d=112+10*Math.sin(i*13);
    c.fillStyle=i%3?'#e3a36590':'#ffdeadce';
    c.beginPath();c.arc(d*Math.sin(a),d*Math.cos(a),1.5+1.4*Math.sin(i),0,Math.PI*2);c.fill();
  }
  c.fillStyle='#ffe4b6';c.rotate(-.31);
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(0,73);
    c.bezierCurveTo(-140,-8,-56,-114,0,-55);c.bezierCurveTo(56,-114,140,-8,0,73);
    c.fill();c.fillStyle=i%2?'#ffe4b6':'#bb7046';c.translate(0,-14);c.scale(.79,.78);
  }
}

export const tableAt={x:-.75,y:.44,z:.64,angle:-.069};
export function buildTable(score){
  const {fixed,bake,box,panel,rod,mesh,shadow,turn,up,lit}=createKit();
  const berry='#9b3c58',vanilla='#ffedc6',gold='#daa45a',ink='#3a2842';
  const printed=(w,h,draw)=>new T.MeshLambertMaterial({map:print(w,h,draw)});
  shadow(0,.012,0,1.83,1.26);
  for(const dx of [-.443,.443])for(const dz of [-.28,.28]){
    box(dx,.19,dz,.07,.38,.07,'#985742');
    box(dx,.061,dz,.072,.054,.072,gold);
  }
  box(0,.366,0,1.12,.07,.73,'#bc7047');
  box(0,.4,0,1.125,.014,.735,'#d89860');
  panel(0,.408,0,1.123,.734,printed(1024,672,maple),0,up);

  const angle=tableAt.angle;
  shadow(0,.402,.01,1,.64);
  for(const [y,w,h,d,m] of [[.414,.626,.009,.448,berry],[.421,.611,.007,.433,'#d78b58'],
    [.429,.609,.011,.433,vanilla],[.435,.608,.003,.431,'#d3a87d'],[.438,.607,.003,.43,vanilla]]){
    box(0,y,0,w,h,d,m,angle);
  }
  panel(0,tableAt.y,0,.607,.43,new T.MeshLambertMaterial({map:score(1024,768,paper)}),angle,up);
  for(let i=-5;i<=5;i++){
    mesh(fixed,new T.TorusGeometry(.012,.0021,5,12),gold,-.0026*i,.445,.037*i);
  }
  for(const [i,color] of ['#65c4cf','#ff8ca8','#f6be59'].entries()){
    box(.108+i*.072,.43,-.215+.005*i,.061,.003,.076,color,angle);
  }
  box(-.195,.423,.226,.032,.003,.089,berry,angle);
  const stub=printed(420,172,(c,w,h)=>{
    c.fillStyle='#66d6cf';c.fillRect(0,0,w,h);
    c.lineWidth=6;c.strokeStyle=ink;c.strokeRect(12,12,w-24,h-24);
    c.fillStyle=ink;c.font='900 65px serif';c.fillText('★ PARK',28,87);
    c.font='bold 27px monospace';c.fillText('ADMIT ONE    08',43,136);
    c.setLineDash([12,7]);c.beginPath();c.moveTo(320,15);c.lineTo(320,157);c.stroke();
    for(let i=0;i<8;i++)c.fillRect(337,30+i*14,53,4+i%2*4);
  });
  panel(-.352,.412,.13,.205,.084,stub,.31,up);
  shadow(-.431,.402,-.157,.34,.33);
  rod(-.425,.415,-.16,.102,.009,berry);
  rod(-.425,.421,-.16,.093,.006,vanilla);
  const cup=new T.LatheGeometry([[0,.424],[.052,.424],[.068,.44],[.073,.556],[.071,.56],[.065,.56],[.064,.533],[0,.533]].map(p=>new T.Vector2(...p)),48);
  mesh(fixed,cup,'#f594a3',-.425,0,-.16);
  mesh(fixed,new T.TorusGeometry(.044,.011,8,26),'#ee8697',-.497,.489,-.16);
  mesh(fixed,new T.TorusGeometry(.068,.003,6,48),vanilla,-.425,.559,-.16).rotation.x=turn;
  mesh(fixed,new T.CircleGeometry(.065,48),printed(256,256,cocoa),-.425,.551,-.16).rotation.x=up;
  panel(-.425,.488,-.089,.066,.055,new T.MeshBasicMaterial({alphaTest:.5,map:print(160,130,c=>{
    c.fillStyle='#fff4c7';c.font='96px sans-serif';c.textAlign='center';c.fillText('★',80,104);
  })}));
  const pencil=new T.Group();
  fixed.add(pencil);pencil.position.set(.39,.421,.016);pencil.rotation.y=.18;
  box(0,0,0,.022,.021,.274,ink,0,pencil);
  box(0,.011,0,.007,.002,.272,gold,0,pencil);
  box(0,0,.141,.023,.023,.024,'#72adba',0,pencil);
  box(0,0,.165,.021,.02,.024,'#ff93aa',0,pencil);
  mesh(pencil,new T.ConeGeometry(.015,.041,8),'#efac6e',0,0,-.157).rotation.x=up;
  mesh(pencil,new T.ConeGeometry(.004,.012,8),ink,0,0,-.176).rotation.x=up;
  for(const [x,z,r,col] of [[.355,-.211,.024,'#ff6796'],[.443,-.162,.029,'#56bcbe'],[.479,-.245,.022,'#ffb643']]){
    shadow(x,.402,z,.095,.07);
    const pick=new T.Shape();
    pick.moveTo(0,-r);pick.bezierCurveTo(r*1.55,r*.65,r*.72,r,0,r);pick.bezierCurveTo(-r*.72,r,-r*1.55,r*.65,0,-r);
    mesh(fixed,new T.ExtrudeGeometry(pick,{depth:.002,bevelEnabled:false,curveSegments:8}),col,x,.413,z).rotation.set(up,0,x*20);
    box(x,.417,z,.009,.002,.009,lit('#fff5d9'),.8);
  }
  bake();
  fixed.position.set(tableAt.x,0,tableAt.z);
  return fixed;
}
