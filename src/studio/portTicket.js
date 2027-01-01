import { letter } from './coastArt.js';
import { sets,bit } from './portLayout.js';
import { tracks } from './layout.js';

// Keep the complete exposure. The detachable stub lists the cast in the
// original mix, even if the visitor prints the ticket from the wall later.
export async function printPortTicket(shot){
  const photo=new Image();
  photo.src=shot.url;
  await photo.decode();
  const canvas=document.createElement('canvas');
  const w=1200,view=Math.round(1120*photo.height/photo.width),h=view+474;
  const scale=Math.min(1.7,3960/h,Math.max(1,photo.width/1120));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/h);
  const paper='#ffedc2',blue='#191d40',coral='#bc443c',teal='#176068',gold='#ffce63';
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  function oval(x,y,w,h,color,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  rect(0,0,w,h,blue);
  rect(17,17,w-34,h-34,paper);
  rect(25,25,w-50,94,teal);
  letter(c,'时  钟  港    /    发  条  剧  场',303,88,43,paper,'serif');
  letter(c,'✦',600,91,52,gold);
  letter(c,'CLOCKWORK    •    LIVE',905,85,32,gold,'monospace');
  rect(35,134,1130,view+10,blue);
  c.drawImage(photo,40,139,1120,view);
  c.translate(0,view+146);
  rect(32,13,w-64,73,blue);
  letter(c,shot.open?'第 0'+(shot.port.set+1)+' 幕    /    '+sets[shot.port.set]:'开场前    /    钟楼广场',291,62,37,paper);
  letter(c,shot.look?'灯夜场   ✦   MOON':'晴昼场   ✦   SUN',927,62,32,gold);
  for(let j=0;j<46;j++)rect(24+j*25,105,14,3,coral);
  c.save();
  c.globalCompositeOperation='destination-out';
  for(const x of [0,w])oval(x,106,28,28,blue);
  c.restore();
  letter(c,'演出阵容',148,205,37,blue);
  letter(c,'LINEUP',148,254,30,coral,'monospace');
  for(const [i,{id,color}] of tracks.entries()){
    const active=shot.port.band&bit(id);
    const base=active?color:'#cfb584',x=327+151*i;
    c.save();c.translate(x,208);
    oval(0,0,61,61,active?blue:'#f0d5a3');
    for(const s of [-1,1]){
      if(id==='guitar')oval(17*s,-32,10,24,base,.245*s);
      else if(id==='drums')oval(28*s,-20,13,14,base);
      else{
        c.beginPath();c.moveTo(39*s,-38);c.lineTo(34*s,0);c.lineTo(5*s,-14);c.fillStyle=base;c.fill();
      }
    }
    oval(0,3,36,31,base);
    for(const s of [-1,1])oval(s*14,0,4,6,blue);
    oval(0,11,10,8,paper);oval(0,8,4,3,blue);
    letter(c,['吉他','鼓','贝斯','旋律'][i],0,91,25,active?teal:'#8e6959');
    c.restore();
  }
  c.save();c.translate(1013,218);c.rotate(-.13);
  c.strokeStyle=coral;
  for(const r of [85,92]){
    c.lineWidth=r===92?5:2;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  for(const y of [-29,29])rect(-79,y,158,3,coral);
  letter(c,'一里小屋',0,-43,22,coral);
  letter(c,'NO. 11',0,13,36,coral,'monospace');
  letter(c,'✦  PASS  ✦',0,58,20,coral);
  c.restore();
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Empty theatre ticket')),'image/png'));
}
