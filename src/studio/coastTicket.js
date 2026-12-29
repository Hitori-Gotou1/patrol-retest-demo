import { coastStops,coastSeconds } from './coastLayout.js';
import { letter,routeMark } from './coastArt.js';

// Retain every pixel of the photograph, even on a narrow portrait screen.
// The inspector's stamp and the punch in the margin mark the captured stop.
export async function printCoastTicket(shot){
  const photo=new Image();
  photo.src=shot.url;
  await photo.decode();
  const w=1160,height=Math.round(1072*photo.height/photo.width),h=height+525;
  const canvas=document.createElement('canvas');
  const scale=Math.min(1.65,3960/h,Math.max(1,photo.width/1072));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/h);
  const ink=shot.look?'#303359':'#116058',paper=shot.look?'#ffecd7':'#fff3cd',red='#c34333';
  const box=(x,y,width,height,color=ink)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  const circle=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  const names=['海风站',...coastStops.map(stop=>stop.label),'海风站'];
  const pos=shot.journey;
  const stop=[0,...coastStops.map(stop=>stop.at),1].reduce((best,p,i)=>
    Math.abs(pos-p)<best.error?{i,error:Math.abs(pos-p)}:best,{error:Infinity}).i;
  box(0,0,w,h,paper);
  box(0,0,w,144);
  c.save();c.translate(39,14);routeMark(c,114,114);c.restore();
  letter(c,'海 風 電 鉄',344,76,56,paper,'serif');
  letter(c,'U M I K A Z E    L I N E',344,115,20,paper,'monospace');
  letter(c,'沿 海 一 日 券',925,76,55,paper,'serif');
  letter(c,'DAY PASS   •   UM 04   /   604',925,114,21,paper,'monospace');
  box(39,163,1082,height+10);
  c.drawImage(photo,44,168,1072,height);
  c.translate(0,height+195);
  for(let x=0;x<w;x+=19)box(x,9,11,2,'#b88969');
  for(let y=31;y<289;y+=14)box(884,y,2,8,'#b88969');
  letter(c,shot.label,274,88,42,ink,'serif');
  letter(c,'CAR 604   /   '+(pos*coastSeconds).toFixed(2)+' s',689,85,24,ink,'monospace');
  box(99,143,694,7);
  for(let i=0;i<5;i++){
    const x=99+i*173.5,col=i===stop?red:ink;
    circle(x,146,17,col);circle(x,146,9,i===stop?col:paper);
    if(i===stop)circle(x,146,5,paper);
    letter(c,names[i],x,208,28,col);
  }
  letter(c,'一 里 小 屋     /     海 边 的 电 车     •     本 日 限 乘 一 人',449,272,22,ink);
  c.save();c.translate(1022,154);c.rotate(-.15);
  circle(0,0,111,red);circle(0,0,104,paper);circle(0,0,97,red);circle(0,0,95,paper);
  letter(c,'海 风 站',0,-41,26,red,'serif');
  box(-85,-29,170,3,red);box(-85,34,170,3,red);
  letter(c,shot.pose.seated?'乘车':'到站',0,20,44,red);
  letter(c,'U M  0 4',0,70,20,red,'monospace');
  c.restore();
  for(let i=0;i<58;i++)box(20*i,302,20,28,i%2?ink:'#f18163');
  for(let y=0;y<h;y+=5)box(0,y-195-height,w,1,'#75382009');
  c.globalCompositeOperation='destination-out';
  for(const x of [0,w])circle(x,9,23,ink);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Empty ticket')),'image/png'));
}
