import { number,toys } from './catcher.js';

const wine='#8a2147',plum='#301839',cream='#fff3d0',rose='#e9385c',honey='#ffca55';
function text(c,word,x,y,font,color,align='center',width=2400){
  c.fillStyle=color;c.textAlign=align;c.font=font;c.fillText(word,x,y,width);
}
function disc(c,x,y,r,m){
  c.fillStyle=m;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function star(c,x,y,r,m){
  c.fillStyle=m;c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-.1,v=r*(i%2?.49:1);
    c.lineTo(x+Math.sin(a)*v,y-Math.cos(a)*v);
  }
  c.closePath();c.fill();
}

export function sign(c,w,h){
  c.scale(w/1000,h/160);
  c.fillStyle=rose;c.fillRect(0,0,1000,160);
  for(let i=0;i<16;i++){
    c.fillStyle='#ff916e';c.beginPath();c.moveTo(500,130);c.lineTo(i*98-264,0);c.lineTo(i*98-210,0);c.fill();
  }
  for(const y of [7,153]){
    c.fillStyle=wine;c.fillRect(0,y-7,1000,14);
    for(let i=0;i<36;i++)disc(c,10+i*28,y,5,cream);
  }
  for(const s of [-1,1]){
    const x=500+417*s;
    star(c,x,86,55,wine);star(c,x,79,53,honey);star(c,x,79,35,cream);
  }
  c.font='italic 1000 90px sans-serif';c.textAlign='center';c.lineJoin='round';
  c.strokeStyle=wine;c.lineWidth=14;c.strokeText('STAR CATCHER',500,102,682);
  c.fillStyle=cream;c.fillText('STAR CATCHER',500,94,682);
  text(c,'★    H I T O R I   /   P L U S H   C L U B    ★',500,132,'900 23px monospace',cream);
}

export function faceplate(c,w,h){
  c.fillStyle=wine;c.fillRect(0,0,w,h);
  for(let j=0;j<9;j++){
    c.fillStyle=j%2?rose:'#e73358';c.fillRect(j*w/9,0,w/9,h);
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const x=w/2+(202+40*j)*s;
    c.fillStyle=cream;
    c.beginPath();c.moveTo(x,29);c.lineTo(x-18*s,h/2);c.lineTo(x,h-29);
    c.lineTo(x-16*s,h-29);c.lineTo(x-34*s,h/2);c.lineTo(x-16*s,29);c.fill();
  }
  c.fillStyle=plum;c.beginPath();c.roundRect(w/2-155,8,310,h-16,18);c.fill();
  text(c,'★  P R I Z E  ★',w/2,h*.62,'900 30px monospace',honey);
}

export function nightSky(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  for(const [t,color] of [[0,'#161440'],[.41,'#5b3694'],[.72,'#d55b98'],[1,'#ffb58f']])g.addColorStop(t,color);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<200;i++){
    const x=i*2017.23%w,y=i*173.16%h;
    if(i%9===0)star(c,x,y,6+i%11,honey);
    else disc(c,x,y,1+i%3,'#fff3d4cc');
  }
  c.save();
  c.shadowColor='#ffbc70';c.shadowBlur=24;
  disc(c,w*.773,h*.347,85,'#ffe8a4');
  c.restore();
  for(let i=0;i<18;i++){
    const x=w*i/17;c.fillStyle='#433364';c.fillRect(x,h*.7-i%3*20,w/16,310);
    disc(c,x+12,h*.71-i%3*20,4,honey);
  }
  for(const [y,height,color] of [[.67,.08,'#934882'],[.74,.12,'#50286d']]){
    for(let x=0;x<w+77;x+=70)disc(c,x,h*y+Math.sin(x/66)*38,h*height,color);
  }
}

export function glazing(c,w,h){
  for(const [x,d,a] of [[.31,.093,.075],[.43,.023,.085],[1,.09,.042]]){
    c.fillStyle='rgba(255,255,255,'+a+')';c.beginPath();c.moveTo(w*x,0);
    c.lineTo(w*(x+d),0);c.lineTo(w*(x+d-.48),h);c.lineTo(w*(x-.48),h);c.fill();
  }
  const edge=c.createLinearGradient(0,0,w,0);
  for(const t of [0,.01,.056,.94,.995,1])edge.addColorStop(t,t===.056||t===.94?'#7abaec00':'#daffff43');
  c.fillStyle=edge;c.fillRect(0,0,w,h);
}

// Pocket theatre painted on velvet. Keep the lightest part behind the
// silhouette. Curved folds echo the pink curtains in the bedroom.
export function theatre(c,w,h){
  const sky=c.createRadialGradient(w*.5,h*.48,0,w*.5,h*.5,w*.61);
  for(const [t,color] of [[0,'#ca5877'],[.27,'#82315c'],[.6,'#36173f'],[1,'#130f2f']])sky.addColorStop(t,color);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=0;i<430;i++){
    const x=.5+.489*Math.cos(i*216.456),y=.54+.522*Math.sin(199.3464*i);
    if(i%11)disc(c,x*w,y*h,i%4+1,'#ffd98788');
    else star(c,x*w,y*h,6+i%11,'#ffda8d');
  }
  for(const s of [-1,1]){
    c.save();c.translate(w/2,0);c.scale(s,1);
    for(let i=0;i<13;i++){
      const x=w*(.51-.024*i);
      const g=c.createLinearGradient(x-66,0,x+74,0);
      g.addColorStop(0,'#38102eda');g.addColorStop(.44,'#b72652da');g.addColorStop(.68,'#76163fdf');g.addColorStop(1,'#2e0d27e6');
      c.fillStyle=g;c.beginPath();c.moveTo(x-99,0);
      c.bezierCurveTo(x+108,h*.32,x+136,h*.58,x+9,h);
      c.lineTo(x+115,h);c.bezierCurveTo(x+215,h*.65,x+168,h*.47,x+40,0);c.closePath();c.fill();
    }
    c.restore();
  }
}

export function plushCard(shot,index){
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=1600;
  const c=canvas.getContext('2d'),toy=toys[index];
  c.fillStyle=cream;c.fillRect(0,0,1200,1600);
  for(let i=0;i<24;i++){
    c.fillStyle=i%2?rose:toy.ink;c.fillRect(i*50,0,50,18);
  }
  text(c,'★  STAR CATCHER',49,99,'italic 1000 60px sans-serif',wine,'left',557);
  text(c,'H I T O R I  /  P L U S H   C L U B',1154,94,'bold 23px monospace',plum,'right',471);
  c.fillStyle=plum;c.fillRect(45,136,1110,1110);
  c.drawImage(shot,54,145,1092,1092);
  c.strokeStyle=wine;c.lineWidth=2;c.setLineDash([9,10]);
  c.beginPath();c.moveTo(0,1305);c.lineTo(1200,1305);c.stroke();
  text(c,toy.name,55,1434,'900 92px serif',plum,'left');
  text(c,toy.line,58,1514,'bold 40px sans-serif',wine,'left',800);
  c.save();c.translate(1014,1449);c.rotate(-.129);
  disc(c,0,0,122,plum);disc(c,0,0,114,toy.ink);disc(c,0,0,100,cream);
  text(c,'★  星星捕手  ★',0,-42,'900 19px serif',wine);
  text(c,number(index),0,40,'900 93px monospace',plum);
  text(c,'/  0 6',0,74,'bold 24px monospace',wine);
  c.restore();
  c.globalCompositeOperation='destination-out';
  for(const x of [0,1200])disc(c,x,1305,23,plum);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Print failed')),'image/png'));
}
