import { species } from './reefLayout.js';

export async function printSurvey(slots){
  const paper=document.createElement('canvas');
  paper.width=1560;paper.height=1600;
  const c=paper.getContext('2d');
  function block(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function label(text,x,y,size,color,font='sans-serif'){
    c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(text,x,y);
  }
  const navy='#102f46',cream='#f9f2dc',aqua='#80e6dd',gold='#ffc684';
  block(0,0,1560,1600,navy);
  for(let i=0;i<13;i++){
    c.beginPath();
    for(let x=0;x<=1560;x+=4)c.lineTo(x,119+i*13+Math.sin(.011*x+i*.3)*39);
    c.strokeStyle='#60bec547';c.lineWidth=2;c.stroke();
  }
  label('鲸见湾    /    海底观测卡',64,125,70,cream,'serif');
  label('B L U E   T U N N E L    •    F I E L D   N O T E S',68,194,27,aqua,'monospace');
  label('0'+Object.keys(slots).length+' / 04',1219,148,61,gold,'monospace');
  await Promise.all(species.map(async({id,label:name,ink},i)=>{
    const x=60+i%2*735,y=248+Math.floor(i/2)*606;
    block(x,y,705,574,cream);
    if(slots[id]){
      const photo=new Image();photo.src=slots[id];
      await photo.decode();
      c.drawImage(photo,x+12,y+12,681,454);
    }else{
      block(x+12,y+12,681,454,'#d5e4e2');
      label('等待观测',x+280,y+254,36,ink);
    }
    label('0'+(i+1),x+24,y+535,43,ink,'monospace');
    label(name,x+108,y+535,44,navy,'serif');
    label(slots[id]?'OBSERVED':'— — —',x+523,y+535,30,ink,'monospace');
  }));
  label('一里小屋   ·   星砂丸',63,1544,36,cream,'serif');
  label('H O S H I Z U N A     /     0 7',995,1543,26,aqua,'monospace');
  return new Promise((resolve,reject)=>paper.toBlob(blob=>blob?resolve(URL.createObjectURL(blob)):reject(),'image/png'));
}
