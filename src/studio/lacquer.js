// Flat artwork for the carved top. At this scale a millimetre spans two
// units and the tail button lies at (400,960). Keep the story on the bass
// side, clear of the two pickups, pickguard and volume controls.
import { finishes,plate,parts,metalNames,guardNames } from './guitarSpec.js';

const pi=Math.PI;
function noise(seed=127){
  return ()=> (seed=seed*16807%2147483647)/2147483647;
}
function wash(c,colors,x=0,y=0,x1=0,y1=960){
  const g=c.createLinearGradient(x,y,x1,y1);
  colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink));
  return g;
}
function dot(c,x,y,r,ink,ry=r){
  c.beginPath();c.ellipse(x,y,r,ry,0,0,2*pi);c.fillStyle=ink;c.fill();
}
function path(c,d,ink,line,width=1){
  const p=new Path2D(d);
  if(ink){c.fillStyle=ink;c.fill(p);}
  if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p);}
}
function glint(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);
  path(c,'M0 -1 Q.06 -.08 .73 0 Q.06 .08 0 1 Q-.06 .08 -.73 0 Q-.06 -.08 0 -1',color);
  c.restore();
}
function flecks(c,count,maxY=960){
  const rand=noise(73);
  for(let i=0;i<count;i++){
    const x=rand()*800,y=rand()*maxY,r=rand();
    if(r>.93)glint(c,x,y,6+13*rand(),'#ffefb2');
    else dot(c,x,y,.5+r*2.6,i%2?'#fff3ddbd':'#99ecffbe');
  }
}
function whale(c){
  flecks(c,320);
  const moon=c.createRadialGradient(194,414,20,194,414,152);
  moon.addColorStop(0,'#fff3cdae');moon.addColorStop(1,'#53ffff00');
  dot(c,194,414,152,moon);
  dot(c,194,414,57,'#fff3bc');
  path(c,'M42 560 Q180 432 342 460 M90 470 Q223 375 355 375 M553 234 Q688 381 764 361',null,'#fffbd09e',2);
  for(let i=0;i<36;i++){
    const x=i*24;
    path(c,'M'+x+' 945 q-18 -85 32 -113 t50 -80',null,'#91ffe746',5);
  }
  // A breaching humpback, with a separate silhouette for the pleated belly.
  const body='M281 706 Q223 687 211 635 C190 530 257 515 238 468 C227 435 161 474 116 524 Q93 551 85 599 L66 631 Q87 632 91 625 C113 699 205 714 267 724 Q299 744 304 789 Q342 774 309 734 Q364 735 387 687 Q332 680 281 706Z';
  path(c,body,wash(c,['#3ebce3','#162a69','#128acc'],85,490,275,682),'#aef6ff',4);
  path(c,'M238 468 C255 511 194 538 211 635 Q220 676 271 706 C187 678 116 542 238 468Z','#b3edeb');
  for(let i=0;i<6;i++){
    c.save();c.translate(-i*6,1);
    path(c,'M236 475 Q194 535 198 602 Q204 661 251 692',null,'#227b9f',1.8);c.restore();
  }
  path(c,'M171 566 Q192 637 251 649 Q248 613 209 569 M116 540 Q53 515 46 555 Q81 551 104 578','#274187','#adf7ff',3);
  dot(c,160,531,6,'#000f25');dot(c,161,529,2,'white');
  glint(c,127,599,23,'#8dffff');
  const rand=noise(4);
  for(let i=0;i<57;i++)dot(c,121+rand()*33,546+rand()*94,rand()*2,'#f6ffffb3');
  for(let i=0;i<8;i++){
    c.save();c.translate(0,i*11);
    path(c,'M-30 682 Q69 651 145 738 T445 792 T818 753',null,i%3?'#67ffffa9':'#fff1b4',i%2?2:4);
    c.restore();
  }
  for(let i=0;i<21;i++)glint(c,rand()*780,746+rand()*111,6+rand()*14,'#fff2bf');
}
function sakura(c){
  const rand=noise(516);
  path(c,'M-50 832 Q141 703 123 540 Q115 493 161 417 Q125 529 152 570 Q195 462 284 473 Q212 500 159 606 Q140 711 325 752 Q111 734 78 799 L-40 928','#411736','#ebaf74',3);
  path(c,'M78 775 Q262 623 273 548 M138 613 Q74 567 66 453 M422 899 Q578 848 708 855 M116 322 L289 373',null,'#dd964e',6);
  function flower(x,y,r){
    c.save();c.translate(x,y);c.rotate(rand()*pi);c.scale(r,r);
    const fill=wash(c,['#ff6f95','#ffe9df','#fff4e3'],0,0,0,-1);
    for(let i=0;i<5;i++){
      c.rotate(pi*.4);
      path(c,'M0 0 C-.49 -.17 -.52 -.94 -.098 -1 L0 -.85 L.105 -1 C.52 -.95 .47 -.21 0 0',fill,'#ffbf87',.021);
      for(let j=-1;j<=1;j++){
        const v=-.35-rand()*.18;
        path(c,'M0 0L'+.11*j+' '+v,null,'#be3e71',.018);
        dot(c,.11*j,v,.039,'#fcb02e');
      }
    }
    c.restore();
  }
  for(let i=0;i<67;i++){
    c.save();c.translate(rand()*820,rand()*940);c.rotate(rand()*2*pi);
    dot(c,0,0,3+5*rand(),i%3?'#ffd2ccba':'#ffe692',7+rand()*14);
    c.restore();
  }
  for(const f of [[83,469,37],[244,389,40],[157,481,68],[116,690,56],[212,636,86],[75,571,47],[250,755,45],[338,803,55],[420,839,34],[539,817,36],[609,776,52],[664,511,57],[603,457,40],[205,292,28],[128,366,29],[298,522,28]])flower(...f);
  flecks(c,110);
}
function coast(c){
  const rand=noise(36);
  dot(c,189,423,85,'#fffcbd');
  for(let i=0;i<41;i++)dot(c,rand()*815,145+rand()*311,25+rand()*85,'#ffebc869',rand()*5);
  path(c,'M0 465 Q123 382 265 481 L451 499 608 451 713 428 884 436 V546 H0','#ad4276');
  c.fillStyle=wash(c,['#fb714c','#ffb44f','#aa608c','#503975','#102451'],0,500,0,959);
  c.fillRect(0,499,806,490);
  for(let i=0;i<572;i++){
    const y=501+rand()*427;
    const x=i%2?195+(rand()-.5)*(y-427)*.72:rand()*813;
    dot(c,x,y,3+rand()*24,i%2?'#ffeda29c':'#fff9d543',1+rand()*3);
  }
  path(c,'M-20 496 Q98 453 139 504 L284 537 H0 M815 434 L530 551 H815','#583164');
  for(const x of [103,682]){
    const y=x<200?478:474;
    c.fillStyle='#39274d';
    c.fillRect(x-4,y-224,9,372);c.fillRect(x-34,y-197,68,6);c.fillRect(x-25,y-175,50,5);
    for(let j=-1;j<=1;j+=2)c.fillRect(x+j*28-3,y-205,7,12);
  }
  path(c,'M0 286 Q243 348 419 298 T820 279 M0 298 Q274 405 683 299 L817 291 M0 359 Q159 406 383 345',null,'#291d43',3);
  // The coastal train and the bridge cross the reflected sunset.
  c.save();c.translate(-35,623);c.rotate(-.124);
  c.fillStyle='#1c1c3e';c.fillRect(0,80,900,21);
  for(let i=0;i<7;i++)path(c,'M'+i*148+' 100l75 52 75 -52v95',null,'#241c42',8);
  for(let i=0;i<4;i++){
    c.save();c.translate(202*i,0);
    path(c,'M2 78 V9 Q5 1 15 1 H185 Q197 2 198 11 V78Z','#482541','#27193b',3);
    c.fillStyle='#f86f58';c.fillRect(3,54,194,6);
    for(let j=0;j<7;j++){
      c.fillStyle=j===5?'#ffab4b':'#ffe284';c.fillRect(12+j*25,19,20,24);
      if(rand()<.5)dot(c,23+j*25,41,6,'#b75552',8);
    }
    c.restore();
  }
  c.restore();
  for(let i=0;i<12;i++)glint(c,rand()*760,610+rand()*230,14,'#fff2b6');
}
function pond(c){
  const rand=noise(212);
  for(let i=0;i<24;i++){
    const x=rand()*790,y=rand()*932;
    for(let j=1;j<=4;j++){
      c.beginPath();c.arc(x,y,12*j,1,6);c.strokeStyle='#fff2bc8a';c.lineWidth=2;c.stroke();
    }
  }
  for(const [x,y,r] of [[110,344,54],[264,746,56],[130,689,35],[90,607,69],[580,512,51],[675,469,37],[461,884,59],[290,399,38]]){
    c.beginPath();c.moveTo(x,y);c.arc(x,y,r,.3,6.1);c.closePath();
    c.fillStyle='#0c7d77';c.fill();c.lineWidth=3;c.strokeStyle='#cde986';c.stroke();
    for(let i=1;i<10;i++)path(c,'M'+x+' '+y+' l'+Math.cos(.62*i)*r+' '+Math.sin(.62*i)*r,null,'#b0ff987d');
  }
  function fish(x,y,turn,k) {
    c.save();c.translate(x,y);c.rotate(turn);c.scale(k,k);
    const gold=wash(c,['#ffe785','#ff6e12','#e32421'],0,-55,0,75);
    path(c,'M-7 50 Q-91 83 -62 167 Q-39 116 -9 101 Q-13 154 46 178 Q96 111 14 46 Q75 36 75 -26 Q47 -22 34 -34 L-33 -35 Q-89 -20 -65 33 Q-20 12 -7 50Z',gold,'#fff6ba',3);
    for(let i=0;i<5;i++)path(c,'M-7 59 Q'+(-58+i*8)+' 88 -62 161 M8 57 Q'+(18+i*11)+' 110 46 175',null,'#ffdd878c',3);
    path(c,'M0 -91 C-60 -92 -63 -17 -36 23 L0 74 Q97 -68 0 -91Z','#fff3cc','#f6bd57',4);
    path(c,'M2 -91 Q-39 -83 -36 -45 Q16 4 41 -40 Q38 -88 2 -91 M-42 -15 Q-7 -34 1 0 T-9 57 Q-40 24 -42 -15',gold);
    for(const s of [-1,1]){
      dot(c,s*34,-63,9,'#ffcd74');dot(c,s*34,-63,6,'#251633');dot(c,s*35,-65,2,'white');
    }
    c.restore();
  }
  fish(193,483,.42,1.25);fish(418,817,1.9,.9);fish(597,326,3.62,.76);
  flecks(c,108);
}
function timber(c,i){
  const rand=noise(9);
  for(let k=0;k<1160;k++){
    const y=k*.88-12;
    c.beginPath();c.moveTo(0,y);
    for(let x=0;x<=840;x+=28)c.lineTo(x,y+5*Math.sin(k*.036+x*.014)+Math.sin(k*.031-x*.038)*6+rand()*4+Math.abs(400-x)*.085);
    c.strokeStyle='rgba(68,8,5,'+((.22+.22*Math.cos(y*.108+Math.sin(y*.053)*2))*(i?1:.23))+')';
    c.lineWidth=rand()*2;c.stroke();
  }
  if(i){
    const edge=c.createRadialGradient(398,554,87,398,552,445);
    edge.addColorStop(0,'#ffecad22');edge.addColorStop(.65,'#a1220877');edge.addColorStop(1,'#421213ed');
    c.fillStyle=edge;c.fillRect(0,0,800,960);
  }else{
    for(let k=0;k<5;k++){
      c.save();c.translate(2*k,6*k);
      path(c,'M35 901 C-2 492 159 566 272 699 S571 799 581 827',null,k===0?'#e5b260':'#f3b65575',2);
      c.restore();
    }
    for(const [x,y,r] of [[141,624,32],[222,696,25],[149,691,13],[433,809,17]])glint(c,x,y,r,'#ffd26e');
  }
}
const tones=[['#060617','#272034','#100f1c','#080617'],['#140b40','#3034a3','#0096bf','#0d2858'],['#681439','#de2d58','#9e1252','#390e36'],['#3f2459','#fd7373','#ffcc67','#ff9538'],['#034660','#36c3ac','#14928d','#063352'],['#942112','#ffc342','#ffb847','#822411']];
export function paintTop(c,index){
  c.save();c.scale(c.canvas.width/800,c.canvas.height/960);
  c.fillStyle=wash(c,tones[index]);c.fillRect(0,0,800,960);
  [timber,whale,sakura,coast,pond,timber][index](c,index);
  const rand=noise(15);
  for(let j=0;j<2800;j++)dot(c,rand()*800,rand()*960,rand()*1.15,'#fff9dd46');
  // Local occlusion beneath the pickup surrounds and bridge; these
  // fittings never move relative to the top, even while turning the guitar.
  c.fillStyle='#1d0a19a1';c.shadowColor='#1c0616';c.shadowOffsetY=7;c.shadowBlur=18;
  for(const [y,w,h] of [[250,106,54],[355,106,54],[144,96,14],[185,96,14]]){
    c.fillRect(400-w,960-2*y-h,2*w,2*h);
  }
  for(const [x,y,r] of [[90,195,18],[138,166,18],[72,137,18],[120,108,18],[-96,372,22]]){
    dot(c,400+x*2,960-2*y,r*2,'#26112699');
  }
  c.restore();
}

// The outer wound strings have a wrapped wire running across the highlight.
// Mipmaps filter the coils to a continuous highlight in the room view.
export function steel(c,w,h,wound){
  c.fillStyle=wash(c,['#dbdae6','#fff','#bbc3dc','#9da3bd','#22192e','#504659','#ecd8ba','#fff','#dbdae6'],0,0,w,0);
  c.fillRect(0,0,w,h);
  if(!wound)return;
  for(let y=-6;y<h+6;y+=8){
    path(c,'M0 '+y+'l'+w+' 8',null,'#2f2138a1',2);
    path(c,'M0 '+(y+2)+'l'+w+' 8',null,'#fff9eaba',1.5);
  }
}

// These tiny catalogue samples never depend on the light or fitted hardware.
let chips;
export function finishChips(){
  return chips??=finishes.map((_,i)=>{
    const el=document.createElement('canvas');
    el.width=128;el.height=154;
    paintTop(el.getContext('2d'),i);
    return el.toDataURL();
  });
}

// A reflected strip light on polished hardware, including the dark seam
// between the workbench and the upper bounce card.
export function chrome(c,w,h){
  c.fillStyle=wash(c,['#322535','#fffbed','#99939a','#fffdfa','#ffffff','#ecd6b6','#654a58','#201a29','#857783','#fff2df','#55474f','#afa0a7','#fff','#30283d'],0,0,w*.32,h*.91);
  c.fillRect(0,0,w,h);
  c.globalAlpha=.59;
  c.fillStyle=wash(c,['#fff','#56475f','#fff','#d6bda1','#fff','#463349','#fff4db','#302838','#fff'],0,0,w,.12*h);
  c.fillRect(0,0,w,h);
  c.globalAlpha=1;
}
export function etch(c,id){
  c.clearRect(0,0,512,512);
  const {paint,metal}=parts(id),ink=metal?'#ebe9ff':'#ffd28a';
  c.strokeStyle=ink;
  for(const r of [141,150,175]){
    c.beginPath();c.arc(256,243,r,0,2*pi);c.lineWidth=r===150?5:2;c.stroke();
  }
  for(let k=0;k<48;k++){
    const z=k*pi/24;
    dot(c,256+163*Math.sin(z),243+163*Math.cos(z),k%3?2:4,ink);
  }
  glint(c,256,188,60,ink);glint(c,201,157,17,ink);glint(c,309,222,19,ink);
  c.textAlign='center';
  c.font='italic bold 43px serif';c.fillText(finishes[paint].title,256,284,238);
  c.font='bold 23px monospace';c.fillText(plate(id),256,336);
  c.font='bold 20px monospace';c.fillText('H I T O R I    /    C U S T O M',256,467,380);
}
export function wood(c,w,h){
  const rand=noise(103);
  c.fillStyle=wash(c,['#32171c','#68392e','#361922'],0,0,w,0);
  c.fillRect(0,0,w,h);
  for(let i=0;i<500;i++){
    const x=w*rand();
    c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+rand()*30,h*.5,x,h);
    c.strokeStyle=i%3?'#10061344':'#ffb26335';c.lineWidth=rand()*3;
    c.stroke();
  }
}

// Star chart on a dark cloth. The gold arcs stay behind the object while
// the player rolls the guitar under the strip lights.
export function cloth(c,w,h,index){
  const {deep,ink,light}=finishes[index];
  const rand=noise(97);
  c.fillStyle=wash(c,[deep,'#1a1127','#110c20'],0,h,w,0);
  c.fillRect(0,0,w,h);
  const g=c.createRadialGradient(w/2,h/2,32,w/2,h/2,w*.58);
  g.addColorStop(0,light+'8a');g.addColorStop(.64,index?ink+'52':'#ab627666');g.addColorStop(1,deep+'12');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.save();c.translate(w/2,h/2);c.rotate(-.52);
  for(let i=0;i<5;i++){
    c.beginPath();c.ellipse(0,0,w*(.49+.01*i),w*(.241+.006*i),0,0,pi*2);
    c.strokeStyle=i%2?'#ffecb018':'#ffcc8939';c.lineWidth=i===2?3:1;c.stroke();
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    glint(c,Math.sin(a)*w*.51,Math.cos(a)*w*.253,19,light);
  }
  c.restore();
  for(let i=0;i<252;i++){
    const x=rand()*w,y=rand()*h;
    if(i%15)dot(c,x,y,rand()*2,'#ffebc07a');
    else glint(c,x,y,4+rand()*12,'#ffdf97cd');
  }
}
export function sleeve(canvas,id,detail){
  const {paint,metal,guard}=parts(id);
  const {name,title,light,deep}=finishes[paint];
  const page=document.createElement('canvas');page.width=1350;page.height=1800;
  const c=page.getContext('2d');
  c.fillStyle='#fff3d7';c.fillRect(0,0,1350,1800);
  c.fillStyle=deep;c.fillRect(42,42,1266,1440);
  c.drawImage(canvas,53,53,1244,1418);
  c.lineWidth=2;c.strokeStyle='#f8d796aa';c.strokeRect(74,74,1202,1376);
  c.fillStyle=light;c.font='bold 27px monospace';c.fillText('H I T O R I    /    C U S T O M',115,145);
  c.fillStyle='#fff5dd';c.font='italic bold 91px serif';c.fillText(title,108,240,560);
  c.textAlign='right';c.font='bold 24px monospace';
  c.fillText(detail?'02   /   DETAIL':'01   /   FULL',1230,1401);
  c.fillStyle=deep;c.font='bold 30px monospace';
  c.fillText('H O M E    S E R I E S     •     '+plate(id),1269,1574);
  c.font='bold 43px serif';
  c.fillText(metalNames[metal]+'金属   /   '+(guard===2?'无护板':guardNames[guard]+'护板'),1269,1662,609);
  c.textAlign='left';c.font='900 111px serif';c.fillText(name,68,1657,577);
  c.fillRect(72,1701,1199,4);
  c.font='bold 27px monospace';c.fillText('六弦工房     ★     一 里 的 家',76,1754);
  for(let i=0;i<32;i++)c.fillRect(993+i*8.7,1723,2+Math.sin(i*4)**2*4,36);
  return new Promise((resolve,reject)=>page.toBlob(blob=>blob?resolve(blob):reject(new Error('Print failed')),'image/png'));
}
