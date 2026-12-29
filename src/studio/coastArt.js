import * as T from 'three';
import { print } from './prints.js';

export const cream='#ffe9bd', blue='#14394b', mint='#177971';
export function letter(c,line,x,y,size,ink=blue,font='sans-serif'){
  c.fillStyle=ink;c.textAlign='center';c.font='900 '+size+'px '+font;c.fillText(line,x,y);
}
export function enamel(w,h,draw){
  return new T.MeshBasicMaterial({map:print(w,h,draw)});
}
export function routeMark(c,w,h){
  const r=w/2;
  c.save();
  c.beginPath();c.arc(r,r,r,0,Math.PI*2);c.clip();
  c.fillStyle='#f77d65';c.fillRect(0,0,w,h);
  c.fillStyle='#ffdd88';c.beginPath();c.arc(r,h*.59,r*.53,0,Math.PI*2);c.fill();
  for(let i=0;i<3;i++){
    c.fillStyle=[mint,'#38b9b4',blue][i];
    c.beginPath();c.moveTo(-1,h);
    for(let x=-1;x<=w;x+=2)c.lineTo(x,h*(.54+i*.094+.065*Math.sin(5*x/w+i*2)));
    c.lineTo(w,h);c.fill();
  }
  c.strokeStyle=cream;c.lineWidth=w*.044;c.beginPath();c.arc(r,r,r*.94,0,Math.PI*2);c.stroke();
  letter(c,'海  風',r,h*.85,w*.171,cream,'serif');
  c.lineCap='round';c.lineWidth=w*.023;
  for(const [x,y] of [[.4,.29],[.59,.22]]){
    c.beginPath();c.moveTo((x-.09)*w,(y-.03)*h);
    c.quadraticCurveTo((x-.03)*w,(y-.047)*h,x*w,y*h);
    c.quadraticCurveTo((x+.043)*w,(y-.063)*h,(x+.09)*w,(y-.05)*h);c.stroke();
  }
  c.restore();
}
export function stationName(c,w,h){
  c.fillStyle='#fff2d6';c.fillRect(0,0,w,h);
  c.fillStyle=mint;c.fillRect(0,h*.69,w,h*.31);
  c.fillStyle='#f78577';c.fillRect(0,h*.657,w,14);
  letter(c,'海　風',w/2,178,162,blue,'serif');
  letter(c,'う　み　か　ぜ',w/2,242,35);
  letter(c,'U M I K A Z E',w/2,306,47,mint,'monospace');
  letter(c,'←  潮 見',174,435,52,cream);
  letter(c,'星ヶ浜  →',w-174,435,52,cream);
  c.save();c.translate(55,52);c.scale(.15,.15);routeMark(c,1000,1000);c.restore();
  c.beginPath();c.roundRect(w-182,75,124,137,24);c.fillStyle=mint;c.fill();
  letter(c,'UM',w-120,123,33,cream);
  letter(c,'04',w-120,190,69,cream,'monospace');
}
export function dial(c,w,h){
  c.translate(w/2,h/2);
  c.fillStyle='#fff0b4';c.fillRect(-w/2,-h/2,w,h);
  for(let i=0;i<60;i++){
    c.fillStyle=blue;
    c.fillRect(i%5?-2:-6,-w*.48,i%5?4:12,i%5?13:34);
    if(i%5===0){
      c.save();c.translate(0,-w*.345);c.rotate(-i*Math.PI/30);
      letter(c,String(i/5||12),0,16,48);c.restore();
    }
    c.rotate(Math.PI/30);
  }
  letter(c,'海風電鉄',0,-64,20,mint);
  for(const [angle,width,length,col] of [[5.7*Math.PI/6,19,114,blue],[4.2,12,166,blue],[1.2,4,189,'#bc384b']]){
    c.save();c.rotate(angle);c.fillStyle=col;c.fillRect(-width/2,-length,width,length+22);c.restore();
  }
}
