// Original print and surface artwork. Painted once at load time, never per frame.
import { CanvasTexture, SRGBColorSpace } from 'three';

export function print(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function text(ctx, str, x, y, size, ink, font = 'sans-serif') {
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '900 ' + size + 'px ' + font;
  ctx.fillText(str, x, y);
}
function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; ++i) {
    const a = i * Math.PI / 5 - 1.36;
    ctx.lineTo(x + Math.cos(a) * r * (i%2 ? .38 : 1), y + Math.sin(a) * r * (i%2 ? .38 : 1));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
export function marquee(c) {
  c.translate(595, 191);
  c.rotate(-.06);
  c.transform(1,0,-.22,1,0,0);
  c.shadowColor = '#ff208a';
  c.shadowBlur = 54;
  for (const offset of [17,9,0]) text(c, 'STARRY', -36, offset+42, 221, offset===17 ? '#45132c' : offset ? '#fb476d' : '#fffce9');
  c.shadowColor = '#ffad38';
  star(c,472,-59,104,'#ffdd62');
  c.fillRect(-469,82, 924,6);
  c.fillRect(-396,95, 360,3);
  star(c,366,-140,26,'#98f9ff');
  c.shadowBlur = 0;
  text(c,'S H I M O K I T A Z A W A      /      B 1 F',0,147,26,'#ffe0c3','monospace');
}
export function timber(c,w,h) {
  const rng = random(834);
  c.fillStyle='#301d24'; c.fillRect(0,0,w,h);
  for (let y=0;y<h;y+=64) {
    for(let x= -Math.floor(rng()*350); x<w; x+=510){
      c.fillStyle=`hsl(${16+rng()*8} 34% ${32+rng()*13}%)`;
      c.fillRect(x+1,y+1,508,62);
      c.fillStyle='#ffe0c74a'; c.fillRect(x+2,y+1,506,2);
      for(let k=0;k<68;k++) {
        c.fillStyle= k%3 ? '#190f1d16' : '#ffdfbc13';
        c.fillRect(x+1+rng()*270,y+2+rng()*57,rng()*232,1+rng()*2);
      }
      c.fillStyle='#150e1890';
      for(const py of [9,53]) c.fillRect(x+12,y+py,3,3);
    }
  }
  const shade=c.createRadialGradient(w/2,h/2,100,w/2,h/2,w*.61);
  shade.addColorStop(0,'#180e1a00');shade.addColorStop(1,'#0e071ab0');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
}
export function wall(c,w,h){
  const rng=random(20);
  c.fillStyle='#221a2d';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=24) for(let x=(y%48?-32:0);x<w;x+=64){
    c.fillStyle=`hsl(330 17% ${21+rng()*10}%)`;c.fillRect(x+1,y+1,62,22);
    c.fillStyle='#f2d3bc21';c.fillRect(x+1,y+1,62,1);
  }
  for(let i=0;i<25000;i++){
    c.fillStyle=i%2?'#17091a26':'#ffeace12';
    c.fillRect(w*rng(),h*rng(),3,2);
  }
}
export function gig(c,w,h) {
  c.fillStyle='#25162f';c.fillRect(0,0,w,h);
  c.strokeStyle='#e9b17a';c.lineWidth=4;c.strokeRect(16,16,w-32,h-32);
  c.strokeRect(24,24,w-48,h-48);
  for(let i=0;i<9;i++){
    star(c,57+49*i,56,12,'#ffbf68');
    star(c,57+49*i,h-53,12,'#ffbf68');
  }
  c.fillStyle='#e64876';c.beginPath();c.arc(256,399,198,0,Math.PI*2);c.fill();
  c.save();c.beginPath();c.arc(256,399,198,0,Math.PI*2);c.clip();
  for(let i=0;i<44;i++) {
    c.fillStyle=i%2?'#ffb760':'#23162f';
    c.fillRect(36,388+i*6,434,1+i*.11);
  }
  c.restore();
  star(c,252,392,177,'#281c39');star(c,255,384,135,'#ffdf95');
  text(c,'LIVE  HOUSE',w/2,117,32,'#fff5d6','monospace');
  text(c,'STARRY',w/2,197,87,'#fff5d6');
  text(c,'夜 を 鳴 ら せ',w/2,647,44,'#fff0e1');
  text(c,'19:30    /    B1F',w/2,687,27,'#f9b392','monospace');
}
export function city(c,w,h) {
  const rng=random(1872);
  const sky=c.createLinearGradient(0,0,0,h);
  ['#3e376b','#834578','#ff846b','#ffc590'].forEach((color,i)=>sky.addColorStop(i/3,color));
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let i=0;i<66;i++) {
    c.fillStyle='#ffe3d880';c.fillRect(w*rng(),h*rng()*.55,2,2);
  }
  c.fillStyle='#ffe9af';c.beginPath();c.arc(744,196,59,0,Math.PI*2);c.fill();
  for(let k=0;k<3;k++) {
    for(let x=0;x<w;){
      const y=140+100*k+rng()*157,b=50+Math.floor(rng()*123);
      c.fillStyle=['#794064','#472d52','#271b39'][k];c.fillRect(x,y,b,h);
      c.fillRect(x+b*.12,y-17,b*.26,17);c.fillRect(x+b*.2,y-48,2,36);
      for(let a=x+9;a<x+b-12;a+=17)for(let j=y+16;j<h;j+=29){
        c.fillStyle=rng()>.75?'#ffc881':'#ffbd9350';c.fillRect(a,j,10,13);
      }
      x+=b-3;
    }
  }
  c.fillStyle='#20162e';c.strokeStyle=c.fillStyle;c.lineWidth=4;
  c.fillRect(198,26,15,h);c.fillRect(155,72,100,9);c.fillRect(155,105,100,9);
  for(let i=0;i<5;i++) {
    c.beginPath();c.moveTo(-36,152+i*13);c.lineTo(201,61+i*15);c.quadraticCurveTo(600,224+22*i,w,40+18*i);c.stroke();
  }
}
export function wash(c,w,h) {
  const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffff98');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,w,h);
}
export function cloth(c,w,h) {
  c.fillStyle='#66273a'; c.fillRect(0,0,w,h);
  for (let i=0;i<6;i++) {
    c.strokeStyle=['#261727','#f3bc87','#cc7752'][i%3];c.lineWidth=6;
    c.strokeRect(5+i*10,5+i*10,w-10-i*20,h-10-i*20);
  }
  for(let x=87;x<w-68;x+=70)for(let y=93;y<h-71;y+=66) {
    c.save();c.translate(x,y);c.rotate(Math.PI/4);
    c.fillStyle='#392237';c.fillRect(-19,-19,38,38);
    c.fillStyle='#ecaa78';c.fillRect(-7,-7,14,14);c.restore();
  }
}
