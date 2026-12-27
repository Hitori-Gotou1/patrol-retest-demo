// Original illustrations for the two little glass slides. The same silhouettes
// are printed in flat inks on the fusuma and the labels in the practice nook.
function sequence(seed){
  return ()=> (seed=seed*16807%2147483647)/2147483647;
}

function paint(c){
  function path(d,fill,stroke,width=2){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
  }
  function dot(x,y,r,ink){
    c.fillStyle=ink;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function glow(x,y,r,ink,fade){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,ink);g.addColorStop(1,fade);
    dot(x,y,r,g);
  }
  function star(x,y,r,ink){
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0 -1 Q.05 -.1 .64 0 Q.05 .08 0 1 Q-.06 .06 -.64 0 Q-.08 -.09 0 -1',ink);
    c.restore();
  }
  return {path,dot,star,glow};
}

function whale(c,paper=false){
  const {path,dot,star}=paint(c),rand=sequence(35);
  const rim=paper?'#5d697b':'#b9ffff',milk=paper?'#ffebca':'#e5ffff';
  const skin=c.createLinearGradient(0,250,120,563);
  skin.addColorStop(0,paper?'#759fa4':'#47e7ea');
  skin.addColorStop(.32,paper?'#537b92':'#207bbd');
  skin.addColorStop(1,paper?'#604362':'#342473');
  const body='M205 297 C294 242 365 219 470 240 Q493 229 532 259 C655 297 696 369 813 367 Q889 362 945 292 C949 235 995 205 1069 202 C1011 232 1028 275 963 299 Q1051 284 1102 348 C1041 323 1002 359 945 312 C887 429 784 423 667 451 C529 502 324 544 209 400 Q151 330 205 297Z';
  c.save();c.lineJoin='round';c.lineCap='round';
  path('M599 415 Q747 441 787 531 Q685 523 588 457Z',skin,rim,3);
  path(body,skin,rim,4);
  c.save();c.clip(new Path2D(body));
  const belly='M167 330 C253 428 540 444 824 390 Q676 525 426 529 Q174 504 167 330';
  path(belly,paper?'#f6c893':'#7bdcfe');
  for(let i=0;i<14;i++){
    const x=184+i*28;
    path('M'+x+' '+(351+62*Math.sin(i/13*1.5))+' q40 76 170 103',null,milk,2.8);
  }
  path('M167 327 C248 415 491 450 775 395',null,milk,4);
  path('M198 316 Q393 190 582 296 Q352 225 198 316Z',rim);
  for(let i=0;i<510;i++){
    const x=rand()*877+173,y=rand()*260+200;
    dot(x,y,rand()**4*3.1+.49,i%6?'#e5ffff82':'#fff8bf');
  }
  c.restore();
  path('M490 393 C530 469 636 464 729 580 C627 557 505 539 465 440',skin,rim,4.5);
  path('M501 434 Q534 496 683 556',null,rim,2);
  path('M968 296 Q1008 312 1054 318 M964 285 Q981 239 1024 220',null,rim,2);
  dot(376,362,13,'#1a1643');dot(372,357,5,'#fffad5');
  path('M348 360 Q360 340 383 341',null,milk,2.4);
  for(const [x,y,s] of [[440,302,17],[609,364,12],[515,329,7],[295,338,8],[690,386,5],[881,363,5]]){
    star(x,y,s,'#fffac9');
  }
  c.restore();
}

function train(c,paper=false){
  const {path,dot}=paint(c);
  const ink=paper?'#644460':'#352454',rim=paper?'#e29464':'#fff2bb';
  // The carriages recede along the same rising curve as the bridge.
  function rail(x){return 504-.31*(x-225)+.00021*(x-225)**2;}
  c.save();
  for(let i=0;i<9;i++){
    const x=216+i*107,y=rail(x),s=1-i*.072;
    path('M'+x+' '+y+'v198h'+36*s+'v-198Z','#412a62');
    path('M'+(x+9)+' '+y+'v178',null,'#ff9b8e',2);
    path('M'+x+' '+(y+133)+' q59 -210 125 -11',null,'#684873',16);
  }
  for(const [dy,color,weight] of [[13,ink,40],[17,'#be5782',5],[0,rim,6],[-10,ink,12],[-35,rim,2]]){
    c.beginPath();
    for(let x=80;x<=1160;x+=10)c.lineTo(x,rail(x)+dy);
    c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  for(let j=5;j>=0;j--){
    const start=246+226*j-14*j*j,s=1-j*.119;
    c.save();c.translate(start,rail(start)-14);c.rotate(-.31+.00042*(start-225));c.scale(s,s);
    c.fillStyle=ink;c.fillRect(3,-158,199,145);
    c.fillStyle=paper?'#f1ad8d':'#ce789c';c.fillRect(0,-150,206,128);
    c.fillStyle='#f44661';c.fillRect(0,-65,206,20);
    c.fillStyle=ink;c.fillRect(0,-142,205,5);
    for(let i=0;i<6;i++){
      c.fillStyle=ink;c.fillRect(8+i*33,-130,28,60);
      c.fillStyle=i%3===0?'#fff4b1':'#ffca68';c.fillRect(11+i*33,-127,22,53);
      if(i===1||i===4){c.fillStyle=ink;c.fillRect(30+i*33,-135,3,112);}
    }
    for(const x of [31,163])dot(x,-16,14,ink);
    c.restore();
  }
  c.translate(247,rail(247)-11);c.rotate(-.065);
  path('M-123 -174Q-121 -191 -102 -191H-26Q-4 -190 0 -169V-14H-126Z','#f4d5c0',rim,4);
  c.fillStyle=ink;c.fillRect(-119,-167,112,89);
  c.fillStyle='#ff5572';c.fillRect(-126,-74,126,24);
  for(const x of [-112,-78,-39]){
    c.fillStyle='#ffc26d';c.fillRect(x,-149,26,62);
  }
  c.fillStyle=ink;c.fillRect(-82,-180,44,11);
  for(const x of [-108,-18]){
    dot(x,-42,14,'#874569');dot(x,-42,9,'#ffffe8');
    if(!paper)paint(c).glow(x,-42,48,'#fff490bd','#ffe17100');
  }
  c.restore();
}

// Skies are drawn once, then projected onto the actual walls and ceiling.
export function stars(c,w,h,warm=false){
  const rand=sequence(176),{dot,glow,star}=paint(c);
  c.fillStyle=warm?'#1c113d':'#0d1747';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<380;i++){
    const x=w*rand(),y=h*(.54+.24*Math.cos(x/w*4.2)+(rand()+rand()-1)*.38);
    const ink=warm?['#f2459610','#f98e4912','#584cff10']:['#394bf713','#02b5bb0f','#9d42f50e'];
    glow(x,y,(.035+.176*rand())*h,ink[i%3],'#00000000');
  }
  for(let i=0;i<4700;i++){
    const x=w*rand(),y=h*rand(),r=rand()**8;
    dot(x,y,.39+r*1.47,i%3?'#cff1ff8e':'#ffe4b4bf');
    if(i%58===0){
      glow(x,y,6+r*18,'#e7f3ffac','#3e9fff00');
      star(x,y,3+r*11,'#fff6dc');
    }
  }
  c.globalCompositeOperation='source-over';
}

export function slideArt(c,w,h,rail){
  const {path,dot,star,glow}=paint(c);
  const rand=sequence(412);
  c.save();c.scale(w/1200,h/720);
  stars(c,1200,720,rail);
  const x=rail?768:352;
  glow(x,230,261,'#ffe286db','#ffac3900');
  dot(x,230,111,rail?'#ffb469':'#fff5ba');
  if(rail){
    c.save();c.translate(x,230);c.rotate(-.26);
    path('M-117 -28C-414 -12 -46 120 200 14Q276 -14 112 -13 C235 0 73 37 -117 14 Q-206 0 -117 -28Z','#ffe6ae');
    c.restore();
  }else{
    for(let k=0;k<42;k++){
      const a=rand()*6.28,r=rand()*93;
      dot(x+Math.cos(a)*r,230+Math.sin(a)*r,rand()*16,'#ffac6129');
    }
  }
  for(const [x,y] of [[94,173],[675,163],[553,565]]){
    let a=x,b=y;
    for(let j=0;j<5;j++){
      const u=a+43+rand()*36,v=b+95*(rand()-.5);
      path('M'+a+' '+b+' L'+u+' '+v,null,'#ffefbd99',1.5);
      dot(a,b,3.6,'#fff6cd');star(a,b,12,'#fff6cd');
      a=u;b=v;
    }
  }
  if(rail)train(c);
  else{
    whale(c);
    c.save();c.translate(678,443);c.scale(.275,.275);whale(c);c.restore();
  }
  for(let k=0;k<64;k++){
    const x=rand()*1040,y=555+rand()*85;
    path('M'+x+' '+y+'q70 -8 147 -5',null,rail?'#ffb59072':'#83ebff68',rand()*4+1);
  }
  c.restore();
  // A feathered perimeter lets the tiny stars continue beyond the slide.
  c.globalCompositeOperation='destination-in';
  for(const [x,y] of [[w,0],[0,h]]){
    const g=c.createLinearGradient(0,0,x,y);
    for(const [t,a] of [[0,0],[.04,.23],[.13,1],[.87,1],[.96,.23],[1,0]])g.addColorStop(t,'rgba(0,0,0,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  c.globalCompositeOperation='source-over';
}

// A continuous two-panel paper print, in the same inks as the little
// tickets taped near the pull. Keep the centre seam clear of key details.
export function fusuma(c,w,h){
  const {dot,star,path}=paint(c),rand=sequence(152);
  c.save();c.scale(w/1200,h/800);
  const paper=c.createLinearGradient(0,0,0,800);
  paper.addColorStop(0,'#ffe6ba');paper.addColorStop(.55,'#fff3d9');paper.addColorStop(1,'#f39a8c');
  c.fillStyle=paper;c.fillRect(0,0,1200,800);
  dot(817,503,144,'#ffaf69');
  for(let i=0;i<98;i++){
    const x=rand()*1200,y=350+rand()*314;
    c.fillStyle='#fffbcd7a';c.fillRect(x,y,80*rand()+18,rand()*6);
  }
  for(let j=0;j<6;j++){
    c.beginPath();c.moveTo(0,800);
    for(let i=0;i<=160;i++){
      const u=i/160;
      c.lineTo(u*1200,548+38*j+34*Math.sin(7*u+j)+12*Math.cos(17*u-2*j));
    }
    c.lineTo(1200,800);c.fillStyle=['#d0aeaf','#b48ca6','#8082a3','#5a698d','#464973','#35365a'][j];c.fill();
  }
  c.save();c.translate(14,390);c.scale(.46,.46);c.rotate(-.19);whale(c,true);c.restore();
  c.save();c.translate(646,464);c.scale(.49,.49);train(c,true);c.restore();
  for(let i=0;i<55;i++){
    const x=rand()*1200,y=30+rand()*520;
    star(x,y,4+rand()*11,i%2?'#da8653':'#b87588');
  }
  path('M35 359 Q190 111 419 99 M52 368 Q236 94 538 117 M741 133 Q994 112 1173 377',null,'#df996aa8',2);
  for(let i=0;i<11200;i++){
    c.fillStyle=i%2?'#55204014':'#fff5ca60';
    c.fillRect(rand()*1200,rand()*800,1+rand()*7,.4+rand()*.77);
  }
  c.restore();
}

export function keepsakes(c,w,h){
  c.fillStyle='#ffedc9';c.fillRect(0,0,w,h);
  c.fillStyle='#662743';c.fillRect(24,22,w-48,94);
  c.fillStyle='#ffe4b7';c.font='bold 55px monospace';c.fillText('REC  01',51,87);
  c.fillStyle='#de4d6c';c.beginPath();c.arc(326,69,18,0,Math.PI*2);c.fill();
  c.textAlign='center';c.fillStyle='#80374c';c.font='bold 40px serif';c.fillText('ひとりの練習室',w/2,180);
  c.fillStyle='#d85270';c.fillRect(26,208,w-52,4);
  for(let i=0;i<3;i++){
    c.fillStyle='#573447';c.font='bold 30px sans-serif';
    c.fillText(['01　 调弦','02　 录音','03　 看星星'][i],187,277+i*56);
  }
  c.fillStyle='#eb8094';c.fillRect(0,h-38,w,38);
}

export function moonDial(c,w,h){
  const {dot,star}=paint(c);
  c.translate(w/2,h/2);
  dot(0,0,248,'#262044');
  for(const [r,ink] of [[235,'#ffbc6c'],[211,'#e79253'],[167,'#665b99']]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  }
  for(let j=0;j<24;j++){
    star(0,189,j%3?9:23,'#fff3af');c.rotate(Math.PI/12);
  }
  dot(0,0,129,'#fff1ae');dot(47,-26,116,'#262044');
  star(74,16,63,'#ffcb71');star(22,-38,20,'#ffeab1');
}

export function floorStars(c,w,h){
  const {glow,star}=paint(c),rand=sequence(23);
  for(let i=0;i<206;i++){
    const x=rand()*w,y=rand()*h,r=rand()**2*14+2;
    glow(x,y,r*4,'#789cff86','#759bff00');
    star(x,y,r,i%2?'#fff498':'#c7f7ff');
  }
}

export function meteor(c,w,h){
  const {star,glow}=paint(c);
  const g=c.createLinearGradient(16,0,w-40,0);
  g.addColorStop(0,'#64ffdc00');g.addColorStop(1,'#fffadf');
  c.fillStyle=g;
  c.beginPath();c.moveTo(0,h/2);c.lineTo(w-42,h/2-4);c.lineTo(w-42,h/2+4);c.fill();
  glow(w-42,h/2,40,'#c3ffff','#78ccff00');
  star(w-42,h/2,28,'#ffffdc');
}
