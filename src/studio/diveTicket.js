import { depthAt, diveLabel, diveSeconds } from './diveLayout.js';
import { letter, routeMark } from './coastArt.js';

function moonStamp(c,ink,paper){
  c.save();
  c.translate(1024,161);c.rotate(-.18);
  c.strokeStyle=c.fillStyle=ink;
  c.lineWidth=6;
  for(const r of [117,106]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    c.lineWidth=2;
  }
  letter(c,'海 月 駅',0,-56,28,ink,'serif');
  letter(c,'K U R A G E',0,83,16,ink,'monospace');
  c.beginPath();c.arc(0,4,53,Math.PI,2*Math.PI);c.fill();
  c.lineCap='round';c.lineWidth=6;
  for(let n=-2;n<=2;n++){
    const x=n*19,bottom=57-6*n*n;
    c.beginPath();c.moveTo(x,0);
    c.bezierCurveTo(x-18,22,x+17,bottom-19,x,bottom);c.stroke();
  }
  c.strokeStyle=paper;
  c.beginPath();c.arc(2,6,41,3.54,4.42);c.stroke();
  c.restore();
}

// Keep the complete native or cropped exposure. The perforation, log and
// depth punch live on the paper outside the photograph.
export async function printDiveTicket(shot){
  const image=new Image();
  image.src=shot.url;await image.decode();
  const height=Math.round(1112*image.naturalHeight/image.naturalWidth);
  const canvas=document.createElement('canvas'),w=1200,h=height+534;
  const scale=Math.min(1.6,3960/h,Math.max(1,image.naturalWidth/1112));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/h);
  const sea=shot.look?'#202b51':'#0b515e',paper='#fff3d6',gold='#ffc069',red='#cf493e';
  const box=(x,y,a,b,col=sea)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  box(0,0,w,h,paper);box(0,0,w,146);
  c.save();c.translate(38,15);routeMark(c,114,114);c.restore();
  letter(c,'萤 火 号',314,82,68,paper,'serif');
  letter(c,'H O T A R U    /    0 8',316,119,21,gold,'monospace');
  letter(c,'潜 航 纪 念 券',952,80,55,paper,'serif');
  letter(c,'WHALE BAY   ›   KURAGE STATION',954,117,23,gold,'monospace');
  box(38,167,1124,height+12);
  c.drawImage(image,44,173,1112,height);
  c.translate(0,height+190);
  for(let i=0;i<60;i++)box(20*i,9,12,2,'#bf8e5e');
  for(let i=0;i<18;i++)box(856,33+15*i,2,9,'#bf8e5e');
  const depth=depthAt(shot.journey);
  letter(c,diveLabel(shot.journey,shot.rising),247,98,52,sea,'serif');
  letter(c,depth.toFixed(1)+' m',644,99,61,sea,'monospace');
  letter(c,(shot.look?'夜 航':'暖 舱')+'     /     '+(shot.journey*diveSeconds).toFixed(2)+' s',247,148,26,sea,'monospace');
  letter(c,'水 深     /     D E P T H',645,148,23,sea,'monospace');
  box(80,182,710,4);
  for(let i=0;i<=60;i++){
    const x=80+710*i/60;
    box(x-1,186,3,i%10?i%5?12:20:34);
    if(i%10===0)letter(c,String(i*2),x,248,22,sea,'monospace');
  }
  const x=80+710*depth/120;
  c.fillStyle=red;c.beginPath();c.moveTo(x-13,160);c.lineTo(x,186);c.lineTo(x+13,160);c.fill();
  box(x-2,180,5,38,red);
  letter(c,'一 里 小 屋     •     鲸 见 湾     ↓     海 月 站',435,293,26,sea,'serif');
  moonStamp(c,red,paper);
  for(let i=0;i<50;i++)box(24*i,320,24,24,i%2?sea:gold);
  c.globalCompositeOperation='destination-out';
  for(const u of [0,w]){
    c.beginPath();c.arc(u,10,25,0,2*Math.PI);c.fill();
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Empty ticket')),'image/png'));
}
