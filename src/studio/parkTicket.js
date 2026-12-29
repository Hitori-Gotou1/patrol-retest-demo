import { pitches, views } from './parkState.js';
import { pitchColors } from './tapes.js';
import { star } from './parkArt.js';

// A separate print on perforated stock. The album always keeps the clean shot.
export async function printParkTicket(shot){
  const image=new Image();
  image.src=shot.url;
  await image.decode();
  const frame=shot.park;
  const w=1080,photoH=Math.round(1000*image.height/image.width),h=photoH+512;
  const scale=Math.min(2,3840/h,Math.max(1,image.width/1000));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/h);
  const paper='#fff1d1',plum='#321c46',berry='#ad3056',gold='#edb95c';
  const ink=frame.night?plum:'#11645f';
  function box(x,y,width,height,fill){
    c.fillStyle=fill;c.fillRect(x,y,width,height);
  }
  function dot(x,y,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function type(label,x,y,size,color=ink,align='left',font='serif'){
    c.textAlign=align;c.fillStyle=color;c.font='900 '+size+'px '+font;
    c.fillText(label,x,y);
  }
  box(0,0,w,h,paper);
  box(0,0,w,148,ink);
  for(let i=0;i<36;i++)box(i*30,0,30,11,i%2?berry:gold);
  c.lineWidth=4;c.strokeStyle=gold;
  c.beginPath();c.arc(91,78,43,0,Math.PI*2);c.stroke();
  for(let i=0;i<8;i++){
    const x=91+43*Math.cos(i*Math.PI/4),y=78+43*Math.sin(i*Math.PI/4);
    c.beginPath();c.moveTo(91,78);c.lineTo(x,y);c.stroke();
    dot(x,y,8,pitchColors[frame.notes[i]]||'#a99eae');
  }
  star(c,91,78,24,paper);
  type('八 拍 游 乐 园',162,87,54,paper);
  type('H I T O R I    P A R K',163,123,21,gold,'left','monospace');
  type(frame.night?'夜场  ☾':'日场  ☀',1038,83,39,paper,'right');
  type('ADMIT  ONE     /     1 • 8',1038,120,21,gold,'right','monospace');
  box(33,167,1014,photoH+14,ink);
  c.drawImage(image,40,174,1000,photoH);
  c.save();
  c.translate(0,photoH+196);
  for(let i=0;i<72;i++)box(i*15,10,9,2,'#b98c71');
  type('一 里 小 屋   /   乘 车 券',43,64,27,berry);
  type(views[frame.view],762,64,30,ink,'right');
  for(let i=0;i<8;i++){
    const x=43+i*92,n=frame.notes[i];
    box(x,91,79,121,pitchColors[n]||'#d5c9dd');
    type('0'+(i+1),x+39,123,22,ink,'center','monospace');
    for(let j=0;j<7;j++)box(x+6+j*10,136,5,2,ink);
    type(pitches[n],x+39,192,n?48:36,ink,'center',n?'monospace':'serif');
    if(i===frame.seat&&frame.view==='ride')dot(x+39,211,10,berry);
  }
  for(let y=29;y<226;y+=14)box(803,y,2,8,'#b98c71');
  c.save();c.translate(938,132);c.rotate(-.136);
  c.strokeStyle=berry;c.lineWidth=7;c.beginPath();c.arc(0,0,102,0,Math.PI*2);c.stroke();
  c.lineWidth=2;c.beginPath();c.arc(0,0,92,0,Math.PI*2);c.stroke();
  type(frame.view==='ride'?'座 舱':'一 圈',0,-37,34,berry,'center');
  type(frame.view==='ride'?'0'+(frame.seat+1):'08',0,34,76,berry,'center','monospace');
  for(const x of [-31,0,31])star(c,x,62,11,berry);
  c.restore();
  box(0,251,w,65,ink);
  type('★   留 给 自 己 的 安 可   ★',42,296,28,paper);
  const code=frame.notes.join('');
  for(let i=0;i<69;i++)box(511+i*5,266,1+((i*13+Number(code[i%8]))%4),34,paper);
  type('Nº '+code,1044,292,25,gold,'right','monospace');
  c.globalCompositeOperation='destination-out';
  for(const x of [0,w])dot(x,10,24,ink);
  c.restore();
  for(let y=25;y<h;y+=4){
    c.fillStyle='#6b253706';c.fillRect(0,y,w,1);
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Empty print')),'image/png'));
}
