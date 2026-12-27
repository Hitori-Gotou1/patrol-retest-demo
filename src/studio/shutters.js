import { MeshLambertMaterial } from 'three';
import { print } from './prints.js';

const w=680,h=536;
const ink='#26213f',ivory='#ffebc2',peach='#ff936f',gold='#ffce6b',pink='#ff6186',mint='#8be0ce';

// The two middle bays are under blue awnings. Keep the largest shapes
// legible from across the street and the little details at walking distance.
function mural(c,id){
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  function oval(x,y,a,b,color,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function path(d,color,weight=0){
    const shape=new Path2D(d);
    if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke(shape);}
    else{c.fillStyle=color;c.fill(shape);}
  }
  function type(s,x,y,size,width,color=ivory,family='sans-serif'){
    c.font='900 '+size+'px '+family;c.textAlign='center';c.fillStyle=color;
    c.fillText(s,x,y,width);
  }
  function gleam(x,y,r,color){
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0 -1Q.08 -.1 .75 0Q.08 .1 0 1Q-.08 .1 -.75 0Q-.08 -.1 0 -1',color);
    c.restore();
  }
  c.lineJoin=c.lineCap='round';
  rect(0,0,w,h,['#674256','#344977','#50315a','#604966','#2c5270','#46456b'][id]);
  if(id===0){
    // A late-night kissaten. The steam cuts through a painted sunset.
    oval(259,247,172,172,'#ef6a58');
    for(let i=0;i<10;i++)rect(68,247+16*i,380,i+2,'#674256');
    oval(258,356,184,29,ink);
    oval(247,345,178,28,ivory);
    oval(248,341,155,19,'#ba6961');
    path('M349 242C458 178 451 313 353 306',ivory,25);
    path('M126 219Q134 330 218 343H276Q358 337 365 219Z',ivory);
    path('M145 239Q172 305 214 326Q155 310 145 239','#d48c70');
    oval(246,218,120,30,ivory);oval(246,219,105,20,ink);
    oval(248,224,89,13,'#914449');oval(217,223,37,3,ivory,-.06);
    for(const a of [0,53]){
      c.save();c.translate(a,a*.3);
      path('M210 189C149 156 251 132 214 91C280 128 185 157 210 189',ivory);
      c.restore();
    }
    gleam(122,166,28,gold);gleam(349,137,18,ivory);
    rect(486,112,103,271,ink);rect(480,106,103,271,gold);
    rect(485,111,93,261,'#71334b');
    [...'喫茶店'].forEach((v,i)=>type(v,532,186+i*83,72,85));
    type('M O O N    R O A S T',336,448,28,400,gold);
  }else if(id===1){
    // A patched denim jacket, hanger and a cardboard luggage tag.
    for(let i=0;i<3;i++)rect(0,166+59*i,w,46,['#6287bd','#69bdbd','#fc9b80'][i]);
    c.save();c.translate(271,275);c.rotate(-.12);
    path('M-28 -163C-19 -221 58 -173 9 -149L0 -138V-121L-106 -70H106L0 -121',ivory,8);
    const coat='M-72 -126L-128 -99L-195 111L-132 130L-94 34L-111 163H111L94 34L132 130L195 111L128 -99L72 -126Z';
    path(coat,ink,18);path(coat,'#648bd4');
    path('M-74 -126L-15 -70L-80 -43L-107 -108ZM74 -126L15 -70L80 -43L107 -108Z',mint);
    path('M-72 -126L0 -62L72 -126Z',ink);
    path('M0 -62V157M-108 128H108M-121 -67L-94 34M121 -67L94 34M-183 77L-128 97M183 77L128 97',ink,7);
    c.setLineDash([8,6]);path('M-104 141H105M-12 -49V127M-37 -26H-83V24L-60 41L-37 24Z',ivory,3);c.setLineDash([]);
    for(let i=0;i<6;i++)oval(11,-39+i*36,5,5,gold);
    oval(62,-4,32,32,pink);gleam(62,-4,26,ivory);
    c.restore();
    path('M466 193C380 108 481 59 526 167',ivory,4);
    c.save();c.translate(516,257);c.rotate(.16);
    path('M-72 -78L-44 -118H44L72 -78V120H-72Z',gold);
    oval(0,-91,10,10,ink);
    type('古',0,-2,76,91,ink);type('着',0,78,76,91,ink);rect(-43,92,86,6,pink);
    c.restore();type('V I N T A G E',510,433,21,184,mint);
  }else if(id===2){
    // Screen-printed gig poster with a long angular guitar and speed stripes.
    c.save();c.translate(313,293);c.rotate(-.18);
    [pink,gold,mint,'#82aeed'].forEach((color,i)=>rect(-415,-142+34*i,823,28,color));
    c.restore();
    oval(310,274,160,160,ink);
    type('LIVE',218,160,93,289,ivory,'system-ui');
    rect(63,172,262,50,ink);type('IN TOWN',193,211,45,245,gold);
    c.save();c.translate(277,348);c.rotate(-.57);
    const body='M-167 -67L-126 -90L-27 -64Q0 -42 87 -69L35 2L99 71L-34 53L-143 85L-76 0Z';
    path(body,ink,21);path(body,pink);
    path('M-107 -63L48 -45L12 -6L52 44L-110 63L-38 0Z',ivory);
    rect(-15,-19,332,38,ink);
    for(let i=0;i<13;i++)rect(3+i*14+i*i*.67,-18,3,36,'#b38280');
    path('M301 -22L390 -34L350 24L301 19Z',gold);
    for(let j=0;j<4;j++){
      oval(312+j*19,-21-j*2,6,6,ink);
      rect(-66,-9+6*j,375,1.8,ivory);
    }
    for(const x of [-67,-38,-10])rect(x,-23,11,46,ink);
    c.restore();
    for(const [x,y,r] of [[429,121,41],[562,284,55],[449,360,29],[85,407,18]])gleam(x,y,r,gold);
    type('下 北 沢   /   B1',479,427,24,221);
  }else if(id===3){
    // A 35 mm rangefinder. Side sprocket holes frame the old photo shop.
    for(const x of [31,604]){
      rect(x,0,45,h,ink);
      for(let j=0;j<15;j++)rect(x+11,37*j,23,19,'#b89497');
    }
    oval(333,262,181,181,'#f9ae59');
    c.save();c.translate(339,247);c.rotate(.1);
    rect(-197,-78,394,208,ink);rect(-197,-92,394,63,ivory);
    rect(-197,112,394,15,ivory);rect(-170,-108,70,17,ink);rect(126,-119,42,28,peach);
    rect(-179,-78,83,34,ink);rect(-171,-73,53,22,mint);
    rect(120,-78,60,37,ink);rect(134,-73,39,25,'#7d79ba');rect(-166,7,60,19,peach);
    for(const [r,color] of [[123,ink],[110,ivory],[102,'#694564'],[86,ink],[68,'#5688a0'],[53,ink],[25,'#514678']])oval(10,9,r,r,color);
    oval(-18,-21,17,12,mint,-.65);oval(34,24,6,6,ivory);
    c.restore();
    gleam(487,118,72,ivory);gleam(561,176,26,gold);gleam(125,313,36,mint);
    type('街角写真館',339,451,54,340);
  }else if(id===4){
    // Two flowing goldfish, one crossing in front of the other.
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
      c.beginPath();c.arc(112*i,477,54-j*11,Math.PI,2*Math.PI);
      c.strokeStyle='#69afc0';c.lineWidth=4;c.stroke();
    }
    function fish(x,y,angle,scale,color){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
      path('M-61 0Q-165 -161 -268 -66Q-170 -78 -146 8Q-207 43 -216 118Q-119 112 -61 0',color);
      path('M-108 -6Q-174 -100 -235 -77M-92 4Q-173 41 -190 93',ivory,4);
      path('M-54 -28Q-66 -95 6 -88L34 -61Z',color);
      oval(3,0,92,68,color);oval(29,15,60,45,ivory);
      path('M-42 7Q24 -90 78 -37Q54 -73 -2 -68Z',ivory);
      path('M15 5Q-41 16 -42 65Q-14 60 15 5',gold);
      oval(63,-7,14,14,ivory);oval(66,-7,9,9,ink);
      c.restore();
    }
    fish(411,179,.23,1.04,peach);fish(263,321,3.31,.81,gold);
    for(const [x,y,r] of [[123,283,18],[145,242,9],[563,156,16],[541,114,9]]){
      oval(x,y,r,r,mint);oval(x,y,r-4,r-4,'#2c5270');
    }
    type('金 魚',119,126,32,102,ivory);
  }else{
    // Flowers spill over the top of a paper sleeve and echo the street planters.
    rect(119,94,438,324,'#8f536c');rect(126,101,424,310,'#573552');
    for(const s of [1,-1]){
      c.save();c.translate(339,392);c.scale(s,1);
      for(let j=0;j<4;j++){
        c.rotate(.23);
        path('M0 0Q-44 -164 5 -243Q43 -165 0 0',j%2?'#469b95':mint);
        path('M0 0L4 -207','#407981',3);
      }
      c.restore();
    }
    for(const [x,y,r,color] of [[228,177,71,ivory],[355,126,81,gold],[468,190,61,pink],[331,234,77,peach]]){
      for(let i=0;i<10;i++){
        const t=i*.2*Math.PI;
        oval(x+Math.cos(t)*r*.62,y+Math.sin(t)*r*.62,r*.43,r*.21,color,t);
      }
      oval(x,y,r*.41,r*.41,ink);oval(x-4,y-5,r*.17,r*.17,gold);
    }
    path('M194 267L445 314L382 466H308Z','#efa477');
    path('M486 264L256 324L308 466H382Z',ivory);
    path('M282 394H410L404 412H290Z',pink);
    type('花屋',341,375,49,114,ink);gleam(92,228,40,gold);gleam(579,282,26,ivory);
  }
}

// Paint highlights across the artwork too, so the murals follow the folds
// of the metal. Keep the edges of every tile dark to hide distant mip seams.
function surface(c,id){
  const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  for(let y=0;y<h;y+=14){
    rect(0,y,w,2,'#120f306b');rect(0,y+2,w,2,'#ffe3dc42');
    rect(0,y+10,w,4,'#25113524');
  }
  const wash=c.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,'#1d143dca');wash.addColorStop(.17,id%3===1?'#83cefb29':'#ff936823');
  wash.addColorStop(.57,'#63357710');wash.addColorStop(1,'#100e2ed9');
  rect(0,0,w,h,wash);
  let seed=74+id;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<680;i++)rect(random()*w,random()*h,random()*6+1,1+random(),i%3?'#200f3336':'#fff2d63f');
  for(const x of [0,w-17]){
    rect(x,0,17,h,'#302942');rect(x+3,0,2,h,'#9d879c');
    for(let y=14;y<h;y+=72)rect(x+7,y,5,5,'#b8a2ad');
  }
  rect(0,505,w,31,'#362b4a');rect(0,506,w,4,'#94768d');
  rect(290,482,100,31,'#30273d');rect(296,486,88,7,'#b09aa7');
}

export function createShutters({panel,turn}){
  const map=print(3*w,2*h,c=>{
    for(let id=0;id<6;id++){
      c.save();c.translate(id%3*w,Math.floor(id/3)*h);
      c.beginPath();c.rect(0,0,w,h);c.clip();
      mural(c,id);surface(c,id);c.restore();
    }
  });
  const material=new MeshLambertMaterial({map});
  return (side,i)=>{
    const door=panel(side*6.816,1.42,2+i*4.24,3.57,2.81,material,-side*turn);
    if(side>0&&i===1){
      // Reuse this tile of the original mural as the counter's framed print.
      door.position.set(6.514,.316,6.24);
      door.scale.set(.555/3.57,.41/2.81,1);
    }
    const uv=door.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++){
      const u=(i*w+3+(w-6)*uv.getX(j))/map.image.width;
      const v=((side<0?h:0)+3+(h-6)*uv.getY(j))/map.image.height;
      uv.setXY(j,u,v);
    }
  };
}
