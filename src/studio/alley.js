// Late local over a shopping street. Everything but the weather uses the same
// coordinates and random stream, so the two prints can be cross-faded in place.
export function paintAlley(c,w,h,rain=false) {
  c.save();
  c.scale(w/1536,h/768);
  let seed=49371;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=colors=>colors[Math.floor(random()*colors.length)];
  const ink='#171630', shadow='#282043', paper='#ffeab0', peach='#ffae71';
  const mint='#95fff5', rose='#ff647a', metal='#525081';
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function rect(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function path(x,y,...points){
    c.beginPath(); c.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  }
  function poly(color,...points){
    path(...points);
    c.fillStyle=color; c.fill();
  }
  function line(color,width,...points){
    path(...points);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function oval(x,y,rx,ry,color){
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    c.fillStyle=color; c.fill();
  }
  function glow(x,y,size,color){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(x-size,y-size,size*2,size*2,g);
  }
  function text(label,x,y,size,color,width,font='Arial, sans-serif'){
    c.fillStyle=color;
    c.font='900 '+size+'px '+font;
    c.textAlign='center';
    c.fillText(label,x,y,width);
  }
  function wire(x,y,r,s,dip,width=2){
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo((x+r)/2,(y+s)/2+dip,r,s);
    c.lineWidth=width;c.strokeStyle=ink;c.stroke();
  }

  // Sky, long rags of cloud, and a few apartment blocks in the haze.
  const colors=rain?['#101637','#34456c','#627395','#ab99bc']:['#16134b','#343777','#906ba9','#fa9098'];
  rect(0,0,1536,409,gradient(0,375,...colors));
  for(let i=0;i<130;i++){
    const x=260+random()*907,y=random()*269,r=.6+random()*1.8;
    if(!rain)rect(x,y,r,r,'#ffecd9bb');
  }
  const moon=rain?'#c5d8ff':'#fff6da';
  glow(890,199,124,rain?'#f8e6ff52':'#ffe2a590');
  oval(890,199,33,33,moon);
  for(let i=0;i<62;i++){
    const x=356+random()*850,y=random()*302,size=7+random()*20;
    const color=pick(rain?['#29366885','#536591cc','#25335b72']:['#d884b02c','#dcacbf34','#28296831']);
    poly(color,x-size*5,y,x+size*5,y-7,x+size,y-size,x-8,y-size*.6);
  }
  for(let i=0;i<2;i++){
    for(let x=340;x<1250;){
      const width=44+random()*70,y=209+i*60+random()*87;
      const wall=i?'#393669':'#595384';
      rect(x,y,width,210,wall);
      rect(x+11,y-16,18,21,wall);
      rect(x+15,y-31,2,21,wall);
      rect(x+14,y-32,4,2,rose);
      for(let j=0;j<6;j++)for(let n=4;n<width-10;n+=14){
        rect(x+n,y+9+j*18,10,8,pick(['#313465','#686193',peach,'#b6b3fc','#ffde98']));
      }
      x+=width+2;
    }
  }

  // Roofline aerials and a distant warning light.
  for(const [x,y] of [[707,211],[778,247],[943,222]]) {
    rect(x,y-32,2,44,'#463e71');
    rect(x-14,y-28,31,2,'#463e71');
    rect(x-9,y-19,19,1,'#463e71');
  }
  // Through the bridge: a second street, shutter fronts and a brightly lit stop.
  rect(517,410,598,80,'#545687');
  for(let n=0;n<23;n++){
    const x=637+17*n;
    rect(x,444,15,50,shadow);
    rect(x+2,452+random()*10,8,20,pick([peach,mint,rose,paper]));
    rect(x,482,13,5,'#926492');
  }
  rect(786,456,53,5,'#fffdda');
  rect(790,461,45,23,'#ffc783');
  for(let i=0;i<4;i++)rect(794+12*i,462,2,24,ink);
  // Vanishing point (811,479). Keep a generous expanse of ground visible
  // below the sills to catch the coloured reflections.
  rect(0,488,1536,280,gradient(488,280,...(rain?
    ['#8487bf','#463c71','#2e3256','#1a2142']:['#856280','#66506d','#443755','#28213f'])));
  poly('#28223f65',751,488,342,768,1183,768,870,488);
  for(const sign of [-1,1]){
    const x=811+sign*280;
    line('#202142',2,x,615,811+sign*27,492);
    line('#d7adc4',3,x,618,811+sign*27,494);
    poly('#efbed7aa',811+sign*37,500,811+sign*120,548,811+sign*137,551);
  }
  for(let i=0;i<10;i++){
    const x=534+i*53;
    poly('#b7aec681',x,598,x+31,598,x+31+(x-800)*.32,637,x+(x-800)*.32,637);
  }
  for(let j=0;j<3;j++){
    const y=500+12*j;
    rect(804-j*2,y,9+j*4,2,'#d4bdd6');
  }
  for(let n=0;n<1500;n++){
    const x=random()*1536,y=490+random()*278;
    rect(x,y,1+random()*26,1+random(),n%2?'#17153024':'#ffd8da18');
  }

  // Streetlights, vending machine and shop windows reflected along the
  // pavement. Short rippled strokes stretch away from each light source.
  function reflection(x,y,width,height,tint){
    c.save();
    c.translate(x,y);
    c.transform(1,0,(x-811)*.00029,1,0,0);
    c.globalAlpha=rain ? .88 : .10;
    for(let band=0;band<4;band++){
      const widthAtBand=width*(.38+band*.3);
      rect(-widthAtBand/2,0,widthAtBand,height,gradient(0,height,tint+'38',tint+'15',tint+'00'));
    }
    for(let i=0;i<88;i++){
      const t=random(),a=(random()+random()-1)*width*(.64+t*.45);
      const length=width*(.08+.61*random())*(.6+t);
      rect(a-length/2,t*height,length,.75+random()*2.6,tint+(i%5?'61':'bc'));
    }
    c.restore();
  }
  for(const [x,y,width,height,color] of [
    [112,611,103,154,peach],[228,617,150,139,rose],[400,610,75,155,'#ffd582'],
    [587,562,55,146,'#ff8a95'],[677,536,32,183,'#ffd684'],[746,507,32,123,mint],
    [810,490,25,158,'#ffe191'],[887,501,33,123,rose],[976,525,45,155,peach],
    [1043,564,54,123,'#bd7cff'],[1149,610,82,171,'#86fafb'],[1284,612,69,150,rose],
    [1372,613,67,154,'#ffcc70'],[1447,615,74,155,'#ff684f']
  ])reflection(x,y,width,height,color);
  oval(565,712,97,20,'#191731');
  oval(565,709,97,19,'#79668b');
  oval(565,710,92,17,'#312843');
  for(let n=0;n<5;n++)rect(511,701+n*4,104,1,'#977084');
  line('#dec4d49a',5,43,687,371,687,443,654);
  line('#b8cee59a',5,1062,664,1134,693,1536,693);

  // Elevated line, signal trusses and lit carriage interiors.
  for(let i=0;i<3;i++)wire(386,312+i*8,1172,290+i*9,29,1.5);
  rect(433,392,738,49,ink);
  rect(432,403,744,23,'#54527a');
  for(let i=0;i<21;i++)rect(441+i*34,401,4,27,'#242241');
  rect(570,424,458,3,'#b47181');
  for(const x of [705,893]){
    rect(x,437,26,60,'#272549');
    rect(x,437,4,63,'#776094');
    poly(ink,x-19,436,x+40,436,x+24,452,x,452);
    rect(x-8,436,13,5,paper);
    glow(x,441,28,'#ffce7470');
  }
  for(let x=491;x<1155;x+=213){
    rect(x+10,343,182,9,metal);
    rect(x,349,208,46,'#ded0d7');
    rect(x,356,207,24,shadow);
    rect(x,382,207,8,'#ef4870');
    for(let n=0;n<10;n++){
      const xx=x+6+n*20;
      rect(xx,358,15,19,gradient(359,18,paper,peach));
      if(n%4===2)line(metal,2,xx-2,392,xx-2,353,xx+17,353,xx+17,392);
      if(random()>.3){
        oval(xx+6,371,4,4,shadow);
        rect(xx+2,374,9,3,shadow);
      }
    }
    glow(x+106,369,104,'#ed70863a');
  }
  rect(573,317,4,87,ink);
  rect(980,317,4,85,ink);
  for(let i=0;i<7;i++)line(ink,3,560+i*64,320,592+i*64,337,624+i*64,320);
  rect(559,317,455,3,ink);rect(564,335,451,3,ink);
  glow(813,443,126,'#ffbf8d5c');

  // Receding shop fronts to either side of the alley.
  const vanish=811;
  const lanterns=[];
  for(const side of [-1,1]){
    const base=side<0?429:1109;
    for(let i=5;i>=0;i--){
      const t=.68**i,x=vanish+(base-vanish)*t,far=vanish+(x-vanish)*.68;
      const top=479-(330+random()*91)*t;
      poly(ink,x,top,far,479+(top-479)*.68,far,479+93*t,x,479+137*t);
      function storey(y,h,color){
        const a=y*t,b=(y+h)*t;
        poly(color,x,479+a,far,479+a*.68,far,479+b*.68,x,479+b);
      }
      storey(-226,145,metal);
      storey(-74,203,pick(['#ee8190','#ef985f','#d883a3','#5a5297']));
      storey(-162,42,'#302654');
      storey(-219,54,pick([ink,'#997ba8','#eb9c80']));
      // Recessed timber doors, shop counters and the kicks of the shutters.
      storey(-73,58,peach);
      storey(104,20,'#2a1e43ac');
      storey(77,6,'#e6b6ba87');
      storey(38,6,'#402543a8');
      storey(-20,8,'#48244f');
      for(let j=1;j<6;j++){
        const dx=(j-.52)*(far-x)/6;
        const unit=t*(1-.05*j);
        const tint=(j+i)%3===1?'#f5b073bb':'#1c153c8b';
        rect(x+dx-5*unit,479-12*unit,10*unit,(16+12*((i+j)%4))*unit,tint);
        rect(x+dx-6*unit,479+61*unit,12*unit,11*unit,'#1d163b8b');
      }
      storey(-102,30,side<0?'#99305c':'#275d74');
      storey(-107,5,side<0?'#ff8099':'#47fdf0');
      for(let j=0;j<6;j++){
        const dx=j*(far-x)/6;
        rect(x+dx,479-230*t*(1-.05*j),4*t,354*t*(1-.05*j),shadow);
      }
      if(i===0)continue;
      c.save();
      c.translate(x,479);c.scale(t,t);
      const color=pick([paper,mint,peach,'#ff93ac']);
      c.translate(-side*28,0);
      rect(-30,-266,60,203,ink);
      rect(-27,-263,54,196,color);
      const word=side<0?['','古着屋','本の森','楽器店','花市場','青果店'][i]:
        ['','喫茶店','居酒屋','雑貨店','写真館','定食屋'][i];
      for(let j=0;j<3;j++)text(word[j],0,-205+j*55,43,ink,45);
      glow(0,-165,110,color+'5b');
      c.restore();
      lanterns.push([x-side*24*t,479-46*t,t*14]);
    }
  }
  function lantern(x,y,r){
    c.save();c.translate(x,y);c.scale(r/20,r/20);
    rect(-1,-53,2,27,ink);rect(-12,-32,24,64,ink);
    oval(0,0,20,28,'#a21f50');
    oval(0,-1,18,27,'#ff653a');
    oval(-1,-2,15,25,'#ffc060');
    for(let i=-6;i<=6;i++)rect(-15,i*3.5,30,1,'#ce3e4277');
    text('夜',0,7,21,'#672036',18,'serif');
    glow(0,0,69,'#ff763360');
    c.restore();
  }
  for(const args of lanterns)lantern(...args);

  // Upper floors with wire railings, partially drawn curtains, pipes and AC.
  function facade(x,width,top,shade){
    rect(x,top,width,619-top,shade);
    rect(x-12,top-11,width+21,18,ink);
    rect(x-14,top-11,width+24,4,metal);
    rect(x+17,top-48,55,40,shadow);
    rect(x+20,top-141,4,108,ink);
    rect(x-18,top-116,75,3,ink);
    for(let j=0;j<4;j++)rect(x-15+j*21,top-123,3,18,ink);
    for(let pos=x+7;pos<x+width;pos+=39)rect(pos,top+12,2,292-top,'#776daa76');
    for(let pos=x+22;pos<x+width-70;pos+=101){
      rect(pos-3,top+24,86,93,ink);
      for(let j=0;j<2;j++){
        const left=pos+j*41;
        rect(left,top+27,38,85,pick([peach,'#39396c','#25284c','#e57873']));
        poly('#14173f7c',left,top+27,left+38,top+27,left+38,top+48,left,top+84);
        rect(left,top+53,39,3,shadow);
        rect(left+8,top+27,2,85,'#4c4076');
      }
    }
    for(let pos=x;pos<x+width;pos+=12)rect(pos,top+85,3,49,ink);
    rect(x,top+81,width,4,ink);
    rect(x,top+80,width,1,'#af759f');
    rect(x-7,top+129,width+14,18,ink);
    rect(x-6,top+130,width+13,4,'#5a4c7b');
    rect(x,top+147,width,13,'#17153489');
    rect(x+width-24,top,9,514-top,ink);
    rect(x+width-18,top,3,514-top,metal);
    for(let u=0;u<2;u++){
      const xx=x+11+74*u, yy=top+147;
      rect(xx,yy,68,44,'#655a85');
      oval(xx+45,yy+21,18,18,ink);
      for(let j=0;j<6;j++)rect(xx+28,yy+8+j*5,34,2,'#59517b');
      rect(xx+5,yy+9,15,4,ink);
      rect(xx+5,yy+15,12,3,rose);
    }
  }
  facade(-36,465,93,'#3c305c');
  facade(1109,476,102,'#252752');

  // A vinyl store. Its island of peach light carries out onto the sidewalk.
  rect(-14,289,436,332,ink);
  rect(12,390,375,208,gradient(390,206,'#fff198','#ffad68','#ce4e67'));
  rect(34,421,351,9,'#ffface');
  for(let n=0;n<15;n++){
    const x=24+24*n;
    rect(x,481,21,70,shadow);
    rect(x+2,487,17,17,paper);
    if(n%2)oval(x+10,495,6,6,rose);
  }
  const jackets=['#443967','#c54d6a','#258493','#fbab47',rose,'#d5c0aa'];
  for(let n=0;n<9;n++){
    const x=28+n*37;
    rect(x,445,33,32,pick(jackets));
    oval(x+14,459,9,9,pick(jackets));
    rect(x+3,472,23,2,paper);
  }
  for(let i=0;i<3;i++){
    const xx=35+i*62;
    rect(xx,514,59,50,shadow);
    for(let j=0;j<24;j++)rect(xx+6+j*2,518,1.6,42,pick(jackets));
  }
  rect(21,545,360,56,'#b43c53');
  for(let j=0;j<5;j++){
    const x=23+68*j;
    rect(x,500,62,62,pick(jackets));
    oval(x+36,531,23,23,ink);oval(x+36,531,7,7,paper);
    rect(x,562,65,4,ink);
  }
  for(const x of [4,104,205,278,388])rect(x,404,9,204,shadow);
  rect(10,575,379,34,shadow);
  rect(218,404,69,203,ink);
  rect(224,413,57,172,gradient(413,172,peach,'#a5485e'));
  rect(224,475,57,4,ink);
  rect(263,506,5,42,paper);
  text('OPEN',250,458,15,paper,52);
  poly('#ffebbd48',131,420,174,420,87,572,44,572);
  poly('#ffebbd39',176,420,193,420,108,572,91,572);
  // Marquee with a projecting LP and canvas awning.
  rect(-8,296,429,87,'#962652');
  rect(-8,302,417,72,'#ff667a');
  rect(-8,306,413,64,'#351933');
  text('B-SIDE',240,359,57,rose,230);
  text('B-SIDE',237,356,57,'#ffe2ae',230);
  for(const [r,color] of [[59,peach],[53,ink],[46,'#653d69'],[42,ink],[36,'#2b2245'],[19,rose],[5,ink]])
    oval(57,325,r,r,color);
  poly('#f2c3c149',40,315,11,303,27,287);
  poly('#f2c3c149',73,335,104,343,94,359);
  poly(ink,-7,374,413,374,432,412,-7,412);
  for(let i=0;i<18;i++){
    const x=24*i-14;
    const tint=i%2?'#8a3154':'#cc4664';
    poly(tint,x,378,x+23,378,x+31,404,x+7,404);
    rect(x+7,404,24,14,'#672343');
    rect(x+7,418,22,3,paper);
  }
  text('R E C O R D S',199,401,20,paper,179);
  glow(188,429,231,'#ff783a47');
  rect(424,191,10,425,ink);
  rect(408,204,69,8,ink);
  rect(404,378,72,7,ink);
  rect(421,206,60,184,ink);
  rect(426,211,50,175,rose);
  for(let i=0;i<4;i++)text('レコード'[i],450,249+42*i,35,'#fff9bd',42);
  glow(448,294,97,'#ff47766e');
  rect(18,609,401,7,'#764970');
  // Sidewalk chalkboard.
  poly(ink,346,529,411,529,439,630,339,630);
  poly('#e79864',351,535,408,535,401,622,344,622);
  poly(shadow,356,540,404,540,397,616,349,616);
  text('LP',380,565,22,paper,39);
  text('SALE',376,585,16,rose,39);
  for(let j=0;j<3;j++)rect(358,590+j*7,28-j*5,2,paper);

  // A late-night soba counter opposite the record shop.
  rect(1109,303,433,312,ink);
  rect(1192,326,346,80,'#bb4548');
  rect(1198,333,339,64,'#ffe7a3');
  text('夜 鳴 き そ ば',1362,380,47,'#79203d',288,'serif');
  rect(1235,423,298,168,gradient(425,157,'#ffe088','#f58148','#9e3850'));
  for(let i=0;i<7;i++){
    rect(1250+i*39,460,32,54,paper);
    for(let j=0;j<5;j++)rect(1262+i*39,468+j*8,6+j%3*4,4,'#ae3955');
  }
  for(let i=0;i<5;i++){
    const x=1237+63*i;
    rect(x,420,8,196,ink);
    for(let j=0;j<4;j++)rect(x+14+j*13,434,4,158,'#762e4a');
    rect(x,547,63,7,ink);
  }
  rect(1222,402,350,23,'#36243b');
  rect(1220,405,354,3,'#a54947');
  rect(1223,422,353,4,paper);
  for(let i=0;i<6;i++){
    const x=1248+i*46;
    rect(x,430,44,56,'#ab2441');
    text('夜鳴きそば★'[i],x+23,470,28,paper,37,'serif');
  }
  rect(1237,585,312,7,'#ae4744');
  for(const x of [1228,1379,1518])lantern(x,475,26);
  glow(1380,454,220,'#ff7d452e');
  rect(1211,611,325,6,metal);
  for(let i=0;i<23;i++){
    const x=1185+i*16;
    rect(x,309,12,5,metal);
    rect(x+3,314,4,11,ink);
  }
  // Soda machine with a cyan-lit display.
  rect(1072,409,128,212,ink);
  rect(1077,414,117,198,'#276792');
  rect(1080,420,111,94,mint);
  for(let i=0;i<3;i++){
    rect(1080,445+i*31,111,7,'#3a4180');
    for(let j=0;j<8;j++){
      const x=1084+j*13,y=424+i*31;
      rect(x,y+3,9,18,pick(jackets));
      rect(x+2,y,5,5,'#114678');
      rect(x,y+9,8,4,'#ffe69c');
      rect(x+1,y+23,6,3,'#9cf9d3');
    }
  }
  rect(1079,519,113,91,'#164277');
  rect(1084,525,68,30,'#63eeec');
  text('SODA',1118,547,20,'#27548a',60);
  rect(1158,523,26,38,ink);rect(1162,526,17,6,rose);
  rect(1093,573,79,26,ink);rect(1093,570,79,3,'#69a4db');
  glow(1133,473,132,'#54ebff70');

  // A parked commuter bike. The wheels carry two elliptic rims and a
  // handful of bright spokes to catch the shop lights.
  for(const x of [96,237]){
    oval(x,627,56,6,'#15162c98');
    c.beginPath(); c.ellipse(x,584,43,44,0,0,Math.PI*2);
    c.lineWidth=7;c.strokeStyle=ink;c.stroke();
    c.lineWidth=2;c.strokeStyle=metal;c.stroke();
    for(let i=0;i<8;i++){
      const dx=41*Math.cos(i*Math.PI/8),dy=41*Math.sin(i*Math.PI/8);
      line('#201e3b88',1,x+dx,584+dy,x-dx,584-dy);
    }
  }
  line(ink,5,237,584,155,584,125,524,141,519,107,518);
  line(ink,5,237,584,133,539,211,542,155,584);
  line(ink,5,96,584,132,539);
  line(ink,5,237,584,211,542,204,507,186,495,220,495);
  line('#2a304b',4,155,584,211,542);
  line(peach,1.4,155,582,211,540,234,580);
  line('#f8a976',2,96,582,132,538,209,541);
  poly('#2c273e',217,509,277,509,269,536,224,536);
  rect(213,506,66,4,ink);
  for(let x=223;x<268;x+=6)rect(x,512,2,24,'#5d516b');
  oval(155,584,13,13,ink);oval(155,584,9,9,metal);
  line(ink,4,155,584,161,599,172,599);
  oval(126,517,17,7,ink);
  rect(60,543,10,5,rose);

  // Mounded, uneven foliage breaks up the straight lines of the street.
  function bush(x,y,size){
    c.save();
    c.translate(x,y);c.scale(size,size);
    oval(0,0,43,3,ink);
    poly('#5d334d',-20,0,-25,-35,25,-35,20,0);
    rect(-28,-35,56,9,'#a44954');
    for(let i=0;i<75;i++){
      const dx=76*(random()-.5),py=-44-random()*56+dx*dx*.016;
      const green=pick(['#27213b','#263654','#317075','#195563']);
      c.save();
      c.translate(dx,py);
      c.rotate(dx*.019);
      poly(green,0,14,7,2,0,-11,-8,-7,-5,8);
      line('#fdd7845c',1,0,4,-8,-7);
      c.restore();
    }
    c.restore();
  }
  bush(311,619,.8);bush(26,632,1.14);bush(1203,634,.78);bush(1494,633,1.16);
  bush(441,620,.54);
  // Near silhouettes crop the distant skyline into a wedge of sky.
  for(const [x,top] of [[546,117],[1039,67]]){
    rect(x,top,13,448-top,ink);
    rect(x+10,top,2,445-top,metal);
    for(let j=0;j<3;j++){
      const y=top+32+j*42;
      rect(x-42,y,93,6,ink);
      line(ink,3,x-33,y+3,x+7,y+32,x+39,y+3);
      for(let n=0;n<4;n++){
        const z=x-38+n*28;
        rect(z,y-14,5,15,ink);
        rect(z-2,y-12,9,3,ink);
        rect(z-2,y-7,9,3,ink);
      }
    }
    rect(x-22,top+145,36,44,ink);
    rect(x-19,top+148,12,33,shadow);
    wire(x+18,top+89,x-13,top+145,-45);
  }
  for(let j=0;j<4;j++){
    wire(0,16*j-150,516+j*23,151+j*29,148,j===2?4:2);
    wire(523+j*20,148+j*29,1049,101+j*36,140-j*9,j===1?3:1.6);
    wire(1049,101+j*36,1611,17*j-80,196-j*11,j%2?1.7:4);
  }
  wire(0,148,553,202,35,4); wire(0,155,553,207,35);
  wire(1044,298,1536,186,95,4);wire(1044,306,1536,192,95);
  // Crossing signal and a lamp on the near corner.
  rect(610,351,8,226,ink);
  for(let j=0;j<6;j++)rect(610,482+j*17,8,8,'#f8ab40');
  for(const s of [-1,1]) {
    line(ink,15,614-24*s,341,614+24*s,398);
    line('#ffb445',10,614-24*s,341,614+24*s,398);
  }
  for(const x of [600,628])oval(x,416,15,16,ink);
  oval(600,416,10,10,'#ff4c49');oval(600,416,6,6,'#ffbeb3');
  glow(600,416,48,'#ff4634ad');
  line(ink,7,1038,461,1038,281,1004,239,954,239);
  rect(938,238,66,12,ink);
  rect(944,247,54,6,mint);
  glow(972,257,92,'#99f5ff9c');
  if(rain){
    rect(0,0,1536,768,gradient(0,660,'#17274860','#275a8135','#1f407811'));
    glow(795,457,289,'#b3d2ff38');
  }else{
    glow(791,398,196,'#eb85bc56');
  }
  // Bloom is strongest at the lettered signs, warmer in the rain.
  c.globalCompositeOperation='screen';
  for(const [x,y,r,color] of [
    [191,326,124,'#ed315c62'],[139,423,159,'#ff8a3833'],[380,361,112,'#ff5f5b34'],
    [1243,428,186,'#ff5b3c52'],[1411,416,191,'#ff664041'],[1131,486,122,'#12dbff51'],
    [672,418,100,'#f5acd931'],[916,500,110,'#ffaa742d'],[813,462,115,'#ffe4a250']
  ])glow(x,y,r,color);
  if(rain){
    glow(492,529,207,'#eb659827');glow(1095,535,176,'#4badfc42');
    for(let i=0;i<100;i++){
      const x=random()*1536,y=588+random()*175;
      c.beginPath();c.ellipse(x,y,3+random()*14,1.2,0,.13*Math.PI,.92*Math.PI);
      c.lineWidth=.8;c.strokeStyle='#8dd5ff73';c.stroke();
    }
  }
  c.restore();
  c.beginPath();
}
