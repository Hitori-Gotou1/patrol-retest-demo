import { dishes, seats } from './sobaMenu.js';
import { drinks } from './streetDrinks.js';

// A detachable souvenir. Always render from the original photo, never from
// the previous preview. No watermarks on the PNG pinned to the bedroom wall.
export async function printSobaTicket(shot){
  const image=new Image();
  image.src=shot.url;
  await image.decode();
  const dish=dishes[shot.meal], drink=drinks[shot.drink];
  const paper='#fff0cc',red='#b93233',blue='#24233f';
  const canvas=document.createElement('canvas');
  const height=Math.round(940*image.height/image.width);
  const scale=Math.min(2,Math.max(1,image.width/940),3750/(height+414));
  canvas.width=Math.round(1000*scale);
  canvas.height=Math.round((height+414)*scale);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/1000,canvas.height/(height+414));
  function rect(x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function type(text,x,y,size,color=blue,align='left',font='sans-serif'){
    c.font='900 '+size+'px '+font;
    c.textAlign=align;
    c.fillStyle=color;
    c.fillText(text,x,y);
  }
  function circle(x,y,r,color){
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  rect(0,0,1000,height+414,paper);
  rect(0,0,1000,12,red);
  type('下 北 沢',32,66,39,red,'left','serif');
  type('S H I M O K I T A Z A W A    /    NIGHT WALK',216,61,21,blue,'left','monospace');
  type(shot.rain?'雨夜':'月夜',969,61,30,blue,'right');
  // Moon and falling rain use the shutter's weather, not today's weather.
  circle(851,48,17,red);
  if(shot.rain){
    for(let i=-1;i<=1;i++){
      c.save();c.translate(850+i*10,48);c.rotate(.33);
      rect(-1.5,-8,3,16,paper);c.restore();
    }
  }else circle(859,42,14,paper);
  rect(26,84,948,height+8,blue);
  c.drawImage(image,30,88,940,height);
  c.translate(0,height+105);
  for(let i=0;i<50;i++)rect(4+20*i,13,11,2,'#ac7961');
  // Indigo seal and a stylised noodle bowl printed on the ticket stub.
  rect(30,40,151,184,blue);
  c.fillStyle=paper;
  c.beginPath();c.arc(105,135,54,0,Math.PI);c.fill();
  rect(82,187,46,6,paper);
  for(const x of [84,105,126]){
    c.beginPath();c.moveTo(x,119);
    c.bezierCurveTo(x+17,104,x-17,88,x,69);
    c.strokeStyle=paper;c.lineWidth=5;c.stroke();
  }
  type('夜',105,172,36,red,'center','serif');
  type('夜鳴きそば   /   夜 食 纪 念 券',207,78,32,red);
  type(dish.name,204,156,64,blue,'left','serif');
  type(drink?drink.name+'   ＋   '+dish.toppings:dish.toppings,206,218,28);
  for(let y=35;y<230;y+=15)rect(716,y,2,8,'#ac7961');
  c.save();c.translate(847,135);c.rotate(-.105);
  c.strokeStyle=red;c.lineWidth=6;c.strokeRect(-91,-86,182,172);
  c.lineWidth=2;c.strokeRect(-82,-77,164,154);
  type(seats[shot.stool],0,-32,32,red,'center');
  rect(-65,-16,130,3,red);
  type('0'+(shot.stool+1),0,56,76,red,'center','monospace');
  c.restore();
  rect(0,248,1000,61,red);
  type('★    一 里 小 屋    ★',31,289,27,paper);
  for(let i=0;i<46;i++)rect(364+i*8,261,2+(i*19)%5,34,paper);
  type('YONAKI  /  そば',966,289,24,paper,'right','monospace');
  return new Promise((resolve,reject)=>canvas.toBlob(
    blob=>blob?resolve(blob):reject(new Error('Empty image')),'image/png'));
}
