// A view across the rooftops, towards the last local train and the sea.
// Work on a fixed illustration grid. The same seeds keep the skyline, windows
// and cloud banks registered when the room changes from sunset to moonlight.
export function horizon(c, w, h, night) {
  c.save();
  c.scale(w/1536,h/960);
  const tone=(sun,moon)=>night?moon:sun;
  let seed=1271;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const choose=list=>list[Math.floor(rand()*list.length)];
  function rect(x,y,width,height,color) {
    c.fillStyle=color;
    c.fillRect(x,y,width,height);
  }
  function path(points) {
    c.beginPath();
    for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  }
  function shape(points,color) {
    path(points);
    c.fillStyle=color;
    c.fill();
  }
  function line(points,color,width=1) {
    path(points);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke();
  }
  function gradient(y0,y1,...colors) {
    const g=c.createLinearGradient(0,y0,0,y1);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function oval(x,y,rx,ry,color) {
    c.beginPath();
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    rect(x-r,y-r,r*2,r*2,g);
  }

  const sky=night?['#111038','#283575','#555598','#d4879e']:
    ['#6158ac','#d57fb3','#ff998b','#ffda99'];
  const light=tone('#fff5b7','#fff8ef');
  rect(0,0,1536,472,gradient(0,450,...sky));
  const sx=1002, sy=night?224:310;
  if(night) {
    for(let i=0;i<230;i++){
      const x=rand()*1536,y=rand()*363;
      rect(x,y,1.2,1.2,'#cde4ffbd');
      if(i%15===0) {
        glow(x,y,13,'#9edaff87');
        rect(x-3,y,7,1,'#caf8ffb2');
        rect(x,y-4,1,9,'#fffed8c9');
      }
    }
  }
  glow(sx,sy,520,tone('#ffb744ed','#838afa6a'));
  glow(sx,sy,210,tone('#ffed8aea','#9bceffa6'));
  glow(sx,sy,88,tone('#ffffbcdc','#c1eeff83'));
  oval(sx,sy,night?43:61,night?43:61,light);

  // Side-lit ragged cloud banks with a warm lower rim and detached wisps.
  seed=1311;
  function cloud(x,y,length,size,slope) {
    c.save();
    c.translate(x,y);
    c.rotate(slope);
    const rim=tone('#ffcd90','#c396be');
    const ink=gradient(-size*1.4,size*.28,...(night?
      ['#252657','#353b79','#935d94']:['#8464a7','#ce6894','#ffa376']));
    const top=[],base=[];
    const wave=rand()*8;
    for(let i=0;i<=96;i++) {
      const t=i/96, dx=length*t;
      const envelope=Math.sin(t*Math.PI);
      const r=envelope*size;
      const height=.63+.25*Math.cos(t*12+wave)+.14*Math.sin(t*21)+.12*Math.cos(t*51)+.1*rand();
      top.push(dx,-r*height);
      base.unshift(dx,r*(.13+.06*Math.cos(t*19)+.07*rand()));
    }
    shape([...top,...base],ink);
    line(base,rim,1+size*.026);
    for(let i=0;i<38;i++) {
      const x=length*rand(),y=size*(rand()*.77-.37);
      const width=length*(.007+rand()*.16);
      shape([x,y,x+width*.55,y-size*.033,x+width,y-1,x+width*.35,y+1],
        i%4?tone('#f7939280','#6263a77d'):rim);
    }
    c.restore();
  }
  for(const args of [
    [-180,44,935,128,.22],[-90,138,772,74,.16],[403,228,405,30,.075],
    [1105,123,730,143,-.19],[1166,174,542,51,-.12],[803,185,211,23,-.05],
    [-44,240,498,47,.05],[2,295,702,33,.045],[1196,274,580,43,-.075]
  ]) cloud(...args);
  for(let i=0;i<90;i++) {
    const x=rand()*1640-120,y=310+rand()*117;
    const span=rand()*173;
    shape([x,y,x+span*.66,y-1-rand()*5,x+span,y-1,x+span*.17,y+2],
      choose(night?['#6261a093','#ad7aaa6e']:['#fff4abb0','#fb8685ab','#ffca87a1']));
  }
  glow(sx,sy,145,tone('#ffef9099','#e4f9ff45'));
  // Curved wings of the gulls over the bay.
  for (const [x,y,s] of [[730,269,10],[796,303,7],[823,286,5],[1102,197,8],[1130,184,4]]) {
    line([x-s,y-s*.45,x-3,y-s*.4,x+1,y,x+s*.55,y-s*.57,x+s,y-s*.62],
      tone('#77446c','#c3bbec'),1.6);
  }
  function ridge(points,color) {
    const jagged=[];
    for(let i=2;i<points.length;i+=2){
      const x0=points[i-2],y0=points[i-1];
      for(let x=x0;x<points[i];x+=2+rand()*6){
        const t=(x-x0)/(points[i]-x0);
        jagged.push(x,y0+(points[i+1]-y0)*t-rand()*5);
      }
    }
    shape([...jagged,points.at(-2),points.at(-1),points[0],points.at(-1)],color);
  }
  ridge([0,261,284,309,388,299,509,368,600,380,688,412,735,399,818,419,856,412,950,449],
    tone('#b66f89','#645087'));
  ridge([1097,449,1320,415,1370,420,1455,393,1536,391,1540,449],tone('#cd8088','#7b6197'));
  const sea=night?['#7567a8','#405998','#253b77','#1d2353']:['#ed9089','#b979aa','#696eb1','#4e5391'];
  rect(0,442,1536,530,gradient(442,826,...sea));
  rect(0,442,1536,2,tone('#ffcb97','#f4abd3'));
  glow(sx,441,196,tone('#ffe485a0','#cfbfff70'));
  for(let i=0;i<1550;i++){
    const t=rand(), y=443+t*t*370, x=rand()*1536;
    const a=(3+rand()*53)*(.3+t);
    rect(x,y,a,.6+t*2, i%3?tone('#ffdac333','#86cdf03e'):tone('#71398540','#110d4d42'));
  }
  for(let i=0;i<610;i++){
    const t=rand(), y=442+t*t*340;
    const x=sx+(rand()-rand())*(95+235*t), span=2+rand()*(9+26*t);
    rect(x-span/2,y,span,.8+t*2.4,i%3?light:tone('#ffd765','#66cbff'));
  }

  // The distant island, lighthouse gallery and causeway.
  const far=tone('#965d81','#423966'), glint=tone('#ffce8b','#ffcb88');
  ridge([1080,469,1120,427,1196,404,1240,387,1316,400,1375,429,1392,449,1440,457,1536,461,1538,475],far);
  rect(1238,346,6,48,far);
  for(let i=0;i<4;i++)rect(1233-i,345-i*3,16+i*2,2,far);
  rect(1238,330,6,6,glint);
  rect(1236,328,10,2,far);
  rect(1240,315,2,14,far);
  if(night)glow(1241,333,18,'#ffd379d4');
  rect(1040,468,324,3,far);
  for(let i=0;i<13;i++)rect(1043+i*15,469,3,9,far);
  for(let i=0;i<120;i++) {
    const x=1112+rand()*293, y=457+rand()*14;
    rect(x,y,2+rand()*5,2,glint);
    rect(x,482+rand()*41,4,1.8,tone('#ffdba885','#f4b29090'));
  }
  seed=5523;
  ridge([0,302,136,331,278,353,352,349,526,422,606,438,658,472,752,484,830,503],tone('#925784','#403365'));
  shape([0,484,538,476,831,502,622,515,951,714,1536,830,1536,960,0,960],tone('#aa6c85','#524677'));

  // Stepped terraces. The slope of each pitched roof catches the remaining
  // light, while a handful of windows stay lit on both sides of the street.
  const ink=tone('#392741','#191833');
  function house(x,y,s) {
    const width=s*(1.2+rand()*.65), rise=.34*s;
    const front=choose(night?['#545181','#514b79','#42436c']:['#faad87','#dc8581','#f6b991']);
    const side=choose(night?['#282345','#292a57','#38335f']:['#854d76','#754878','#a66178']);
    const roof=choose(night?['#393562','#364077','#4b3975']:['#4b3b6b','#9a4969','#5d517d']);
    const shine=tone('#ffbe88','#9488bd');
    const right=x+width,edge=right-s*.61;
    rect(x,y,width,s,side);
    rect(x,y,width,s*.074,'#32153e4d');
    shape([edge,y,right-.3*s,y-rise,right,y,right,y+s,edge,y+s],front);
    shape([x-3,y,x+.29*s,y-rise,right-.29*s,y-rise,edge,y],roof);
    for(let i=1;i<7;i++) {
      const a=i*s*.045;
      line([x-2+a,y-a,edge+a,y-a],'#15143a40',.8);
    }
    line([x+.28*s,y-rise,right-.29*s,y-rise,right+3,y+2],shine,.02*s+1);
    line([x-3,y,edge,y,right-.29*s,y-rise],ink,.052*s);
    for(let i=0;i<3;i++) {
      const a=x+.08*s+(edge-x)*i/3;
      for(const t of [.14,.58]) {
        const win=rand()<(night ? .55 : .19)?glint:ink;
        rect(a,y+s*t,s*.18,s*.2,win);
        rect(a+s*.08,y+s*t,s*.016,s*.2,side);
        rect(a-s*.025,y+s*(t+.20),s*.23,.02*s,ink);
      }
    }
    shape([edge,y,right-.3*s,y-rise,right,y,right,y+s*.072,right-.3*s,y-rise+s*.072,edge,y+s*.072],'#88426445');
    rect(edge+s*.17,y+s*.14,s*.27,s*.2,ink);
    rect(edge+s*.19,y+s*.16,s*.105,s*.16,glint);
    if(s>60) {
      const px=x+.52*s,py=y-.56*s;
      rect(px,py,s*.014,.32*s,ink);
      for(let i=0;i<4;i++)rect(px-.11*s,py+i*.032*s,.21*s,1.5,ink);
      rect(x,y+s*.46,width,s*.032,ink);
      rect(x,y+s*.46,width,1.5,shine);
    }
  }
  function tree(x,y,s) {
    // Grouped leaf masses pick up a narrow rim of light from the sea.
    const shadow=tone('#49375a','#201f43');
    oval(x,y,s*.61,s*.72,shadow);
    for(let i=0;i<11;i++) {
      const a=rand()*Math.PI;
      const px=x+Math.cos(a)*s*.57,py=y-Math.sin(a)*s*.69;
      const r=(.17+rand()*.25)*s;
      oval(px,py,r,r,shadow);
      for(let k=0;k<7;k++) {
        const dx=rand()*.75;
        oval(px+dx*r,py-r*(.55+rand()*.38),r*.24,r*.2,
          k%3?tone('#88475e','#343260'):tone('#b66464','#4d4676'));
      }
    }
  }
  function row(start,end,bottom,slant,size) {
    for(let x=start;x<end;) {
      const s=size*(.7+rand()*.6);
      house(x,bottom+(x-start)*slant-s*rand()*.56,s);
      x+=s*(1.04+rand()*.43);
    }
  }
  row(-40,680,402,.124,21);
  row(-60,670,429,.092,31);
  glow(388,497,380,tone('#ff928797','#9686bf4a'));
  tree(113,454,42);
  tree(467,496,55);
  tree(641,487,24);
  row(-50,585,476,.123,46);
  row(-85,640,515,.12,64);
  row(520,798,563,.47,34);
  tree(328,524,38);
  tree(709,609,54);
  // Diagonal viaduct and the two-tone electric train.
  c.save();
  c.transform(1,.20,0,1,0,449);
  rect(0,100,1590,425,tone('#684261','#292443'));
  rect(0,80,1570,23,ink);
  rect(0,83,1570,6,tone('#ce715e','#695384'));
  for(let x=0;x<1536;x+=108) rect(x,100,19,108,tone('#aa5b68','#463b64'));
  const teal=tone('#22616a','#1e4758');
  for(let x=182;x<790;x+=208) {
    rect(x,71,205,10,ink);
    rect(x,16,204,56,teal);
    rect(x,24,204,32,'#f9d899');
    rect(x,15,204,6,ink);
    rect(x,15,204,1.7,glint);
    rect(x+42,9,64,6,ink);
    line([x+130,15,x+149,-1,x+127,-11,x+140,-11],ink,2);
    for(let j=0;j<10;j++){
      const wx=x+5+20*j;
      rect(wx,29,15,22,ink);
      rect(wx+1,30,12,18,choose(['#ffbe70','#fff2be','#ffda96']));
      rect(wx+2,30,2,18,'#ffffec');
      if(j%4===0) line([wx-2,64,wx-2,25,wx+17,25,wx+17,64],ink,1.2);
    }
    rect(x,63,204,1.5,'#ffcd81');
    if(x>580) {
      shape([x+204,16,x+235,7,x+235,65,x+204,72],teal);
      shape([x+204,23,x+235,14,x+235,47,x+204,56],'#fff0ae');
      for(let k=0;k<3;k++)rect(x+207+9*k,27-2*k,7,20,'#443653');
      for(let i=0;i<2;i++){
        oval(x+210+18*i,61-i*5,3,3,light);
        glow(x+210+18*i,61-i*5,19,'#ffca75c9');
      }
    }
  }
  for(let x=51;x<1536;x+=202) {
    rect(x,-30,4,118,ink);
    rect(x-18,-29,36,4,ink);
    line([x,-3,x+10,-27],ink,2);
  }
  rect(0,-10,1536,1.4,ink);
  rect(0,-29,1536,1,ink);
  glow(821,54,70,tone('#ffb45677','#ffd09a67'));
  for(let x=0;x<1536;x+=24) rect(x,68,2,13,ink);
  rect(0,68,1536,2,ink);
  c.restore();
  row(-50,1024,598,.19,76);
  tree(350,656,95);
  tree(716,743,83);
  tree(1230,814,67);
  row(-70,1370,677,.156,112);
  tree(35,754,142);
  tree(989,810,140);
  row(-123,1460,794,.089,166);
  tree(553,959,120);
  tree(1491,963,138);
  rect(0,767,1536,193,gradient(767,960,'#16205500','#10093172'));
  glow(547,565,450,tone('#f97a564c','#414ec833'));
  // Overhead cables and insulators in the near foreground.
  function wire(ax,ay,bx,by,dip,width) {
    c.beginPath();
    c.moveTo(ax,ay);
    c.quadraticCurveTo((ax+bx)/2,(ay+by)/2+dip,bx,by);
    c.lineWidth=width;
    c.strokeStyle=ink;
    c.stroke();
  }
  c.save();
  c.translate(143,0);
  c.rotate(-.074);
  rect(-12,64,22,933,ink);
  rect(8,64,2,933,tone('#fdac76','#a070aa'));
  for(const y of [132,163,287,432]) {
    rect(-70,y,142,7,ink);
    line([-60,y,0,y+54,59,y],ink,4);
    for(const x of [-61,-41,44,62]) {
      rect(x-2,y-22,4,22,ink);
      for(let i=0;i<3;i++)rect(x-6,y-17+i*4.6,12,3,ink);
      rect(x-5,y-17,10,1,glint);
    }
  }
  for (const x of [-46,16]) {
    rect(x,202,31,60,ink);
    rect(x-3,202,37,6,ink);
    rect(x+28,208,2,49,'#af696e');
    wire(x+15,205,0,127,-88,2.7);
    wire(x+21,246,0,297,69,3);
  }
  for(let i=0;i<13;i++)rect(i%2?-23:9,314+i*23,14,4,ink);
  c.restore();
  rect(859,551,6,196,ink);
  for (const y of [568,603]) {
    rect(836,y,52,3,ink);
    line([846,y,862,y+21,879,y],ink,2);
  }
  for(let i=0;i<3;i++){
    wire(-30,-5+i*26,92+i*55,117+i*13,30,2.6);
    wire(93+i*55,117+i*13,840+i*21,568,150+i*15,1.65);
    wire(-14,213+i*32,146+i*22,274,39,3);
    wire(154+i*22,274+i*9,840+i*21,603,107+i*20,i===1?4:2);
  }
  c.restore();
  c.beginPath();
}
