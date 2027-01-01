import { skyLabel, islands } from './soarLayout.js';
import { moonLabel } from './moonLayout.js';
import { voyageLabel } from './voyageLayout.js';
import { letter } from './coastArt.js';

// Only the paper adapts to the photograph. Keep the entire exposure, even
// on portrait screens, and leave space for the message underneath the view.
export async function printPostcard(shot,message){
  const title=shot.soar?'风铃群岛':shot.moon?'星海列車':shot.voyage?'星 砂 丸':'白 灯 塔';
  const photo=new Image();
  photo.src=shot.url;
  await photo.decode();
  const canvas=document.createElement('canvas');
  const w=1200,view=Math.round(1100*photo.height/photo.width),h=view+396;
  const scale=Math.min(1.7,3960/h,Math.max(1,photo.width/1100));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/h);
  const blue='#194360',red='#b73737',paper='#fff2d8',sand='#dbbda0';
  const rect=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);};
  function circle(x,y,r,ink){
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function shape(path,ink){
    c.fillStyle=ink;c.fill(new Path2D(path));
  }
  rect(0,0,w,h,paper);
  for(let x=-48;x<w;x+=48){
    const ink=x%96?red:blue;
    for(const y of [0,h-17])shape('M'+x+' '+y+'h30l-13 17h-30Z',ink);
  }
  rect(47,47,1106,view+6,blue);
  c.drawImage(photo,50,50,1100,view);
  c.save();c.translate(0,view+50);
  letter(c,title,165,104,56,blue,'serif');
  letter(c,shot.soar?'FUURIN   /   SKY MAIL':shot.moon?'HOSHIMI   /   NIGHT RAIL':shot.voyage?'HOSHIZUNA   /   WHALE BAY':'SHIRO    /    LIGHTHOUSE',485,100,24,blue,'monospace');
  rect(66,130,655,2,sand);
  rect(66,232,655,2,sand);
  c.fillStyle=blue;c.textAlign='left';c.font='600 38px serif';
  c.fillText(message.trim()||(shot.soar?'风穿过云海，把铃声捎给你。':shot.moon?'下一站是月亮，鲸在等你。':shot.voyage?'从鲸见湾，寄一片海给你。':'灯塔亮了，海上也回了一盏灯。'),68,201,650);
  letter(c,shot.soar?'一 里 小 屋     •     云 海':shot.moon?'一 里 小 屋     •     星 見 台':shot.voyage?'一 里 小 屋     •     鲸 见 湾':'一 里 小 屋     •     海 风 站',236,284,24,red);
  letter(c,'A I R    M A I L',587,284,22,blue,'monospace');

  // A little perforated, two-colour illustration on the stamp.
  c.save();c.translate(940,52);c.rotate(.039);
  rect(0,0,210,230,sand);rect(2,2,206,226,'#fffcf1');
  for(let i=5;i<230;i+=10){
    if(i<210)for(const y of [0,230])circle(i,y,3.6,paper);
    for(const x of [0,210])circle(x,i,3.6,paper);
  }
  rect(12,12,186,206,shot.moon?'#363669':shot.look?'#44467e':'#fd926b');
  circle(81,96,48,'#ffdf85');
  shape('M12 127L80 110 127 128 198 89V218H12Z','#216981');
  shape('M12 142L66 134 109 158 198 121V218H12Z',blue);
  if(shot.soar){
    shape('M102 121Q43 61 84 36Q114 17 144 36Q184 62 125 121Z',red);
    shape('M110 121Q72 56 114 28Q155 51 118 121Z',paper);
    rect(99,119,29,5,blue);rect(103,133,21,14,paper);
    for(const x of [103,121])rect(x,124,3,10,blue);
  }else if(shot.moon){
    shape('M15 144L99 112H115L186 151H160L109 115L42 144Z','#1a203b');
    for(const x of [0,16,28,37,44,49])rect(39+x,148-x*.64,115-2*x,3,paper);
    for(const [x,y] of [[34,61],[119,42],[151,57],[174,27],[167,84]])letter(c,'✦',x,y,18,paper);
  }else if(shot.voyage){
    shape('M33 165Q49 113 87 72Q133 23 166 46Q170 88 95 128L74 172Z','#123450');
    shape('M165 49Q161 96 66 145Q106 122 165 49Z',paper);
    shape('M112 89Q66 74 31 122L108 99Z','#153c58');
    circle(122,78,3.5,paper);
    for(const [x,y] of [[45,142],[78,158],[29,133],[98,142],[113,131]])circle(x,y,2.5,paper);
  }else{
    shape('M107 179L119 77H144L155 179Z',paper);
    shape('M114 119L117 96H146L149 119Z',red);
    rect(109,72,45,8,blue);rect(118,51,27,21,'#fff3a6');
    shape('M109 51L131 29 154 51Z',red);
  }
  shape('M12 181L54 157 127 148 198 168V218H12Z','#142f46');
  letter(c,shot.soar?'雲　海　郵　便':shot.moon?'星　空　郵　便':'海　風　郵　便',105,202,20,paper);
  c.restore();
  c.translate(859,180);c.rotate(-.204);
  c.globalAlpha=.91;c.lineWidth=5;c.strokeStyle=red;
  for(const r of [101,110]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();c.lineWidth=2;
  }
  for(const y of [-34,34])rect(-94,y,188,3,red);
  letter(c,title,0,-51,25,red,'serif');
  const {at,out}=shot.boat??{};
  const stamp=shot.soar?skyLabel(shot.pose):shot.moon?moonLabel(shot.journey):shot.voyage?voyageLabel(shot.journey):at===1?'靠岸':at===0?'外海':out?'离港':'进港';
  letter(c,stamp,0,20,Math.min(48,154/stamp.length),red,'serif');
  if(shot.soar){
    for(const [i,b] of islands.entries()){
      const x=(i-1)*41,lit=!!(shot.pose.rings&b.bit);
      circle(x,64,16,lit?red:sand);
      letter(c,b.mark,x,71,19,lit?paper:blue);
    }
  }else letter(c,shot.moon?'NO. 09':shot.rain?'RAIN':shot.look?'NIGHT':'SUNSET',0,71,20,red,'monospace');
  for(const y of [-18,0,18])c.stroke(new Path2D('M112 '+y+'q17 -9 34 0t34 0t34 0t34 0'));
  c.restore();
  for(let y=0;y<h;y+=4)rect(0,y,w,1,'#8e432308');
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Empty postcard')),'image/png'));
}
