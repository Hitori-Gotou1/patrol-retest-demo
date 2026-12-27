import { MeshBasicMaterial } from 'three';
import { print } from './prints.js';

// Put the two railway prints, timetable, signs and shop windows on one
// sheet. They are painted just once, including the lights inside the shops.
function artwork(c){
  const night='#242044', paper='#ffe9bd', plum='#ab315a';
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function text(str,x,y,px,color,width,font='sans-serif'){
    c.fillStyle=color;c.font='900 '+px+'px '+font;
    c.textAlign='center';c.fillText(str,x,y,width);
  }
  function sky(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  for(let i=0;i<2;i++){
    c.save();c.translate(i*336,0);
    rect(0,0,336,504,paper);
    c.beginPath();c.rect(9,9,318,486);c.clip();
    rect(0,0,336,504,i?sky(0,330,'#1c376e','#268eae','#ffc59e'):sky(0,330,'#973867','#f26068','#ffb26b'));
    c.fillStyle=paper;c.beginPath();c.arc(168,223,96,0,Math.PI*2);c.fill();
    if(i){
      for(let j=0;j<6;j++)rect(0,274+j*8,336,5,'#2b6891');
      for(let j=0;j<4;j++)rect(120+j*11,274+j*8,94-j*22,4,paper);
      for(const x of [70,88,280]){
        c.beginPath();c.moveTo(x,165-x%17);c.lineTo(x+7,171-x%17);c.lineTo(x+14,165-x%17);
        c.strokeStyle=paper;c.lineWidth=3;c.stroke();
      }
    }else{
      for(let j=0;j<28;j++){
        const y=207+(j*137%109);
        rect(j*12,y,16,120,'#6c2e5b');rect(j*12+4,y+6,3,8,paper);
      }
    }
    // Viaduct and a two-colour commuter train crossing the disk.
    rect(0,312,336,220,night);
    for(let j=0;j<3;j++){
      const x=9+j*99;
      rect(x,276,96,31,paper);rect(x,299,96,5,plum);
      for(let k=0;k<6;k++)rect(x+5+k*15,282,11,12,night);
      for(const a of [15,68])rect(x+a,307,13,6,night);
    }
    for(const x of [61,279]){
      rect(x,203,5,109,night);rect(x-8,212,21,4,night);
    }
    rect(0,222,336,2,night);
    text(i?'海へ。':'夜行',168,105,85,paper,271,'serif');
    text(i?'海  風  来  信':'最  後  の  電  車',168,395,37,paper,275);
    text(i?'SEA BREEZE':'LAST TRAIN',168,460,26,i?'#94ece2':'#ffaf85',260,'monospace');
    c.restore();
  }
  c.save();c.translate(672,0);
  rect(0,0,352,504,night);rect(0,100,352,335,'#ffe4bb');
  text('下 北 沢',176,71,55,paper,310);
  text('SHIMOKITAZAWA',176,480,28,paper,304,'monospace');
  text('新宿方面',176,164,44,night,290);
  rect(22,186,308,5,plum);
  for(const [i,time] of ['23:34','23:48','00:02'].entries()){
    const y=255+i*78;
    text(i===2?'終電':'各停',76,y,38,i===2?plum:night,90);
    text(time,223,y,54,i===2?plum:night,159,'monospace');
  }
  c.restore();

  // A wash of indigo glass keeps the near prints dimmer than the cabin.
  rect(0,0,1024,504,sky(0,504,'#2514386c','#39274d42','#341c464c'));

  // Indigo and vermilion split curtains, and perpendicular blade signs.
  for(let i=0;i<2;i++){
    const fabric=i?'#245071':'#a22747';
    for(let j=0;j<3;j++){
      const x=132*j;
      rect(x,504+i*132,132,132,sky(504+i*132,132,night,fabric,fabric));
      for(const y of [525,620])rect(x,y+i*132,132,3,'#ffbb87');
      text((i?'夜喫茶':'小料理')[j],x+66,603+i*132,83,paper,114,'serif');
    }
    const x=396+i*116;
    rect(x,504,116,264,sky(504,264,'#fb8856',paper,'#ffd47d'));
    for(let j=0;j<2;j++)text((i?'珈琲':'地酒')[j],x+58,618+j*104,88,fabric,99,'serif');
  }
  // A frosted pane backlit by the counter and a row of bottles.
  rect(628,504,396,264,sky(504,264,'#853341','#ffb963','#fff2ab','#a14542'));
  for(let i=0;i<12;i++){
    const x=636+i*32,y=634+i*23%56;
    rect(x,y,20,84,'#723044');rect(x+6,y-17,8,18,'#723044');
    rect(x+3,y+8,14,17,'#ffb05f');
  }
  rect(628,706,396,62,night);
  for(let i=0;i<10;i++)rect(637+i*41,504,6,264,night);
  for(const y of [602,681])rect(628,y,396,6,night);

  for(let i=0;i<2;i++){
    const y=504+i*132;
    rect(932,y,92,132,i?sky(y,132,'#d05a2d','#fff498','#d05a2d'):sky(y,132,'#971d38','#ff733d','#971d38'));
    for(let j=0;j<12;j++){
      rect(932,y+11*j,92,2,'#6b2527ac');
      rect(932,y+11*j+2,92,2,'#ffc56d88');
    }
  }

  // Four different runs of balconies silhouetted behind the line.
  rect(0,768,1024,256,sky(768,256,'#514073','#322d56'));
  for(let row=0;row<4;row++){
    const y=773+row*63;
    for(let i=0;i<20;i++){
      const x=13+51*i;
      rect(x,y+6,39,40,night);
      const light=(13*i+7*row+i*row)%17;
      rect(x+3,y+9,33,32,light<7?'#ffc393':light<11?'#ed89ac':'#655181');
      rect(x+18,y+9,3,32,night);
      rect(x+3,y+9,33,4,'#fdd4ba7f');
    }
    rect(0,y+35,1024,3,night);
    for(let x=0;x<1024;x+=8)rect(x,y+37,2,11,night);
    rect(0,y+47,1024,4,'#846987');rect(0,y+51,1024,4,night);
  }
}

export function buildUnderpass(kit){
  const {box,rod,panel,lit,glow,turn,up}=kit;
  const paper=new MeshBasicMaterial({map:print(1024,1024,artwork)});
  const frame='#251f37', trim='#855163', amber=lit('#ffb569'), ruby=lit('#ff5942');
  const warm=glow('#ff9055',.51);
  function cut(part,u,v,a,b){
    const uv=part.geometry.attributes.uv;
    // Inset the edges to keep the neighbouring print out of the mip levels.
    for(let k=0;k<uv.count;k++){
      uv.setXY(k,(u+3+(a-6)*uv.getX(k))/1024,1-(v+3+(b-6)*(1-uv.getY(k)))/1024);
    }
  }
  function sign(x,y,z,w,h,angle,u,v,a,b){
    cut(panel(x,y,z,w,h,paper,angle),u,v,a,b);
  }
  // Low roofs step down at the middle to keep a gap below the crescent.
  const roofs=[[-5.62,-17.6,8.14],[-1.57,-18.8,7.24],[2.48,-17.5,8.32],[6.53,-18.2,6.85]];
  for(const [i,[x,z,h]] of roofs.entries()){
    box(x,h/2,z-.86,4.04,h,1.7,'#40305c');
    sign(x,h-1.96,z,4,3.88,0,256*i,768,256,256);
    box(x,h+.02,z-.73,4.16,.09,1.86,'#815979');
    box(x-.85,h+.32,z-.44,1.08,.66,.87,'#41325f');
    if(i%2===0){
      box(x+.98,h+.52,z-.42,.045,1.12,.05,frame);
      box(x+.98,h+.94,z-.42,.53,.035,.05,frame);
      box(x+.98,h+1.1,z-.42,.08,.08,.08,ruby);
    }
  }
  for(const side of [-1,1]){
    const angle=-side*turn, cafe=side>0?1:0;
    // One poster on each side, with the timetable beside the night train.
    const posters=cafe?[[-6.26,1]]:[[-6.26,0],[-5.19,2]];
    for(const [z,cell] of posters){
      box(side*1.806,2.38,z,.096,1.05,.735,frame);
      box(side*1.758,2.38,z,.022,1.005,.682,trim);
      sign(side*1.744,2.38,z,.644,.96,angle,336*cell,0,cell===2?352:336,504);
      box(side*1.77,2.914,z,.16,.038,.756,trim);
    }
    // The conduits connect the displays along the brickwork.
    box(side*1.836,3.16,-5.58,.037,.033,3.16,frame);
    for(const z of [-4.6,-5.6,-6.6])box(side*1.812,3.16,z,.021,.072,.049,trim);
    rod(side*1.795,2.42,-6.88,.039,1.45,frame);
    for(const y of [1.9,2.86])rod(side*1.795,y,-6.88,.047,.067,trim);
    // Wrap the first bay around the corner towards the viewer. Everything
    // beyond the fence is scenery, leaving the centre of the lane open.
    box(side*2.46,1.26,-10.238,1.87,2.52,.116,frame);
    sign(side*2.46,1.12,-10.17,1.7,1.52,0,628,504,304,264);
    for(const x of [1.59,2.45,3.32])box(side*x,1.1,-10.124,.071,2.19,.116,trim);
    box(side*2.46,.43,-10.116,1.81,.062,.173,frame);
    box(side*2.46,2.23,-10.064,1.9,.135,.49,frame);
    box(side*2.46,2.18,-9.817,1.88,.033,.026,amber);
    for(let j=0;j<3;j++)sign(side*2.45+(j-1)*.59,1.87,-9.91,.573,.58,0,132*j,504+cafe*132,132,132);
    box(side*1.39,1.91,-10.02,.395,.86,.17,frame);
    sign(side*1.39,1.91,-9.93,.35,.81,0,396+cafe*116,504,116,264);
    panel(side*2.07,1.38,-9.804,2.1,2.53,warm);
    panel(side*1.76,.027,-9.86,2.22,2.82,warm,0,up);
    for(let j=0;j<6;j++){
      const z=-10.85-j*1.12;
      sign(side*1.445,1.21,z,.945,1.31,angle,628,504,304,264);
      if(j%2===cafe)continue;
      const x=side*1.13;
      box(x,1.96,z,.016,.29,.016,frame);
      cut(rod(x,1.68,z,.137,.346,paper),932,j===3?636:504,92,132);
      for(const y of [1.496,1.864])rod(x,y,z,.093,.042,frame);
      panel(x,1.69,z+.154,1.38,1.29,warm);
    }
  }
}
