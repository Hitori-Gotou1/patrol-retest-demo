// Printed surfaces on the paper rides. Drawn only on first opening.
const cream='#fff3ce',indigo='#322458',berry='#ad2351';
export function star(c,x,y,r,color){
  c.beginPath();
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5,l=i%2?r*.47:r;
    c.lineTo(x+l*Math.sin(t),y-l*Math.cos(t));
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function plaque(c,w,h,name,ink,fill){
  c.fillStyle=fill;c.fillRect(0,0,w,h);
  c.lineWidth=h*.05;c.strokeStyle='#f7ba61';c.strokeRect(7,7,w-14,h-14);
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+h*.65+'px serif';c.fillText(name,w/2,h*.56,w*.75);
  star(c,w*.09,h/2,h*.18,'#ffce65');star(c,w*.91,h/2,h*.18,'#ffce65');
}
export const marquee=(c,w,h)=>plaque(c,w,h,'HITORI',cream,berry);
export const tickets=(c,w,h)=>plaque(c,w,h,'TICKET',indigo,cream);
export function stub(c,w,h){
  c.fillStyle=cream;c.fillRect(0,0,w,h);
  c.fillStyle=berry;c.fillRect(0,0,w,59);c.textAlign='center';
  c.fillStyle=cream;c.font='bold 40px serif';c.fillText('入 场 券',w/2,46);
  c.fillStyle=indigo;c.font='bold 84px serif';c.fillText('08',w/2,134);
  c.font='bold 22px monospace';c.fillText('ONE RIDE',w/2,167);
}
export function plaza(c,w,h){
  c.scale(w/600,h/420);
  c.fillStyle='#fff0b1';c.fillRect(0,0,600,420);
  c.fillStyle='#22848e';c.fillRect(7,6,586,408);
  for(let i=0;i<1200;i++){
    const x=13+(i*37.2)%571,y=9+(i*19.12)%397;
    c.fillStyle=i%3?'#c6ffec31':'#20284522';
    c.fillRect(x,y,3+i%8,.5+i%3*.25);
  }
  for(const [x,y,r,color] of [[54,352,51,'#255783'],[468,293,119,'#d86377'],[204,121,136,'#334d7d'],[92,282,69,'#f7b76c']]){
    c.fillStyle=color;c.strokeStyle='#ffd88c';c.lineWidth=3;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();
    c.lineWidth=1;c.beginPath();c.arc(x,y,r-6,0,Math.PI*2);c.stroke();
  }
  c.lineCap='round';
  for(const [d,color] of [[69,indigo],[65,'#ffd290'],[56,'#d87974']]){
    c.strokeStyle=color;c.lineWidth=d;
    c.beginPath();c.moveTo(250,396);c.bezierCurveTo(222,303,331,286,285,218);
    c.quadraticCurveTo(239,174,210,155);c.stroke();
  }
  for(let i=0;i<19;i++){
    const t=i/19;
    star(c,247+43*Math.sin(t*3.8)-18*t-15*Math.sin(6*t),395-227*t,5,'#ffefbf');
  }
  c.strokeStyle='#ffdc99';c.lineWidth=1;c.strokeRect(12,11,576,398);
  c.strokeStyle='#18234157';c.lineWidth=2;c.beginPath();c.moveTo(300,0);c.lineTo(300,420);c.stroke();
  for(let i=0;i<52;i++)star(c,20+i*173%554,23+i*83%373,2+i%5,i%3?'#fee691':'#ed9c99');
}
