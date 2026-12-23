import * as T from 'three';
import { print } from './prints.js';

// All signs face the street (-Z). The two openings are cut out of the same
// course of brick, so you see the little stage and lounge move in parallax.
function frontage(c,w,h){
  c.scale(w/13.76,h/7.5);
  c.translate(6.88,0);
  const rect=(x,y,a,b,fill)=>{c.fillStyle=fill;c.fillRect(x,y,a,b);};
  let seed=143;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  rect(-6.88,0,13.76,7.5,'#28233f');
  for(let row=0;row<48;row++){
    for(let x=row%2?-7.07:-6.88;x<6.88;x+=.38){
      const y=row*.16;
      rect(x,y,.369,.15,'hsl('+(248+rand()*33)+' 25% '+(23+rand()*10)+'%)');
      rect(x,y,.369,.009,'#e3d2fa42');
      rect(x,y+.14,.369,.01,'#18152950');
    }
  }
  for(let i=0;i<13000;i++){
    rect(rand()*13.76-6.88,rand()*7.5,.01+rand()*.025,.011,i%2?'#f9d4ff14':'#1111261a');
  }
  for(const side of [-1,1]){
    const x=3.76*side;
    c.clearRect(x-1.59,4.73,3.18,1.74);
    // Rehearsal loft windows, blinds, curtains and thin mullions.
    rect(x-2.25,1.22,4.5,1.73,'#211d32');
    for(let i=0;i<6;i++){
      const a=x-2.19+.735*i;
      const lit=i===1||i===4||i===3&&side>0;
      const g=c.createLinearGradient(0,1.29,0,2.88);
      g.addColorStop(0,lit?'#ffe3b7':'#6c799e');g.addColorStop(1,lit?'#bd6984':'#332e57');
      rect(a,1.29,.69,1.59,g);
      for(let j=0;j<i%3+3;j++)rect(a,1.29+.069*j,.69,.045,'#383050b8');
      rect(a,1.97,.69,.06,'#2c2541');
      rect(a+.08,1.31,.017,1.53,'#fcf9fe60');
      rect(a+.51,1.31,.18,1.56,'#3b234954');
    }
  }
  const shade=c.createLinearGradient(0,0,0,7.5);
  for(const [offset,tint] of [[0,'#130d37cc'],[.36,'#3f245518'],[.5,'#160d2fd4'],[.72,'#ffa3bb17'],[1,'#231a3988']])shade.addColorStop(offset,tint);
  c.globalCompositeOperation='source-atop';
  rect(-6.88,0,13.76,7.5,shade);
}

function headliner(c,w,h){
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#381936');g.addColorStop(1,'#271942');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.strokeStyle='#ff8d99';c.lineWidth=4;c.strokeRect(15,15,w-30,h-30);
  c.save();
  c.translate(548,195);c.rotate(-.062);c.transform(1,0,-.165,1,0,0);
  c.textAlign='center';c.font='1000 201px sans-serif';
  c.shadowColor='#ff2486';
  for(const r of [54,19,6,0]){
    c.shadowBlur=r;c.fillStyle=r?'#ff83bb':'#fff7e6';c.fillText('STARRY',0,34,834);
  }
  c.strokeStyle='#ffc874';c.shadowColor='#ff6a2c';c.lineWidth=9;
  c.beginPath();
  for(let i=0;i<10;i++){
    const alpha=i*Math.PI/5-1.4,r=i%2?48:109;
    c.lineTo(527+Math.cos(alpha)*r,-42+Math.sin(alpha)*r);
  }
  c.closePath();
  for(const r of [37,7,0]){c.shadowBlur=r;c.stroke();}
  c.restore();
  c.font='bold 32px monospace';c.textAlign='center';c.fillStyle='#ffe2b3';
  c.fillText('L I V E   H O U S E    /    下 北 沢    /    B 1 F',w/2,h-39);
}

function flyer(c,w,h,evening){
  const accent=evening?'#ff5684':'#56e4d1';
  const ink='#2f1c37', paper='#ffdfac';
  c.fillStyle=ink;c.fillRect(0,0,w,h);c.textAlign='center';
  c.strokeStyle=accent;c.lineWidth=6;c.strokeRect(13,13,w-26,h-26);
  c.fillStyle=paper;c.font='900 47px sans-serif';
  c.fillText(evening?'TONIGHT':'LIVE HOUSE',w/2,84);
  if(evening){
    c.fillStyle=accent;c.fillRect(38,111,308,68);c.fillStyle=ink;
    c.font='900 38px sans-serif';c.fillText('本日の公演',w/2,159);
    for(const [i,row] of ['OPEN     18:30','START    19:30','CHARGE  ¥2,000','+ 1 DRINK'].entries()){
      c.fillStyle=i%2?paper:accent;c.font='bold 33px monospace';c.fillText(row,w/2,256+i*66);
    }
  }else{
    c.fillStyle=accent;c.beginPath();c.arc(192,277,145,0,2*Math.PI);c.fill();
    c.strokeStyle=ink;c.lineWidth=4;
    for(let r=44;r<145;r+=10){c.beginPath();c.arc(192,277,r,0,2*Math.PI);c.stroke();}
    c.fillStyle=paper;c.beginPath();c.arc(192,277,38,0,2*Math.PI);c.fill();
    c.fillStyle=ink;c.beginPath();c.arc(192,277,10,0,2*Math.PI);c.fill();
    c.fillStyle=paper;c.font='bold 35px sans-serif';c.fillText('夜を鳴らせ',192,478);
  }
  c.fillStyle=accent;c.font='italic 900 45px sans-serif';c.fillText('STARRY ★',192,542);
}

export function buildVenueFront(kit){
  const {box,rod,lit,panel,glow,turn,up,cable,shadow}=kit;
  const ink='#1d182d',edge='#705870',grape='#3b294f',red='#a22d50',brass='#eab278';
  const bulb=lit('#fff2bf'),rose=lit('#ff719e'),mint=lit('#8dfce3');
  const amber=glow('#ff9542',.56),pink=glow('#ff2680',.59),blue=glow('#6764ff',.51);
  const sign=(w,h,paint)=>new T.MeshBasicMaterial({map:print(w,h,paint)});
  const front=(x,y,z,w,h,m)=>panel(x,y,z,w,h,m,Math.PI);
  const facade=sign(2048,1120,frontage);
  facade.alphaTest=.45;
  front(0,3.75,12.48,13.76,7.5,facade);
  for(const y of [.16,3.96,7.36])box(0,y,12.42,13.76,.27,.23,ink);
  for(const y of [.315,3.795,7.19])box(0,y,12.377,13.76,.038,.23,edge);

  // The same narrow wired pane, crash bar and exit plate as the inside door.
  box(0,1.355,12.415,2,2.71,.11,ink);
  box(0,1.252,12.35,1.71,2.49,.085,red);
  box(0,1.81,12.268,.71,.85,.115,ink);
  front(0,1.81,12.204,.6,.739,sign(256,320,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#fff6c3');g.addColorStop(1,'#ffb460');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.strokeStyle='#5b355055';c.lineWidth=1.5;c.beginPath();
    for(let x=-h;x<w;x+=49){
      c.moveTo(x,0);c.lineTo(x+h,h);c.moveTo(x,h);c.lineTo(x+h,0);
    }
    c.stroke();
  }));
  front(0,1.81,12.19,1.82,1.69,amber);
  box(0,.2,12.288,1.67,.36,.044,grape);
  box(0,1.022,12.254,1.48,.104,.148,edge);
  box(0,1.022,12.176,1.43,.051,.023,brass);
  box(0,.036,12.291,2.14,.072,.333,edge);
  const exit=sign(384,128,(c,w,h)=>{
    c.fillStyle='#328a7e';c.fillRect(0,0,w,h);c.fillStyle='#f4fff0';
    c.font='bold 80px sans-serif';c.textAlign='center';c.fillText('EXIT  →',192,93);
  });
  box(0,2.636,12.256,1.07,.349,.142,ink);
  front(0,2.636,12.177,.945,.283,exit);
  front(0,2.636,12.156,2,.84,glow('#50ffdc',.43));
  panel(0,.013,11.976,2.41,2.11,amber,0,up);
  const name=sign(1280,360,headliner);
  box(0,3.266,12.267,3.46,.947,.29,ink);
  front(0,3.266,12.112,3.32,.908,name);
  front(0,3.266,12.106,5.12,2.72,pink);
  for(let i=-11;i<=11;i++){
    box(i*.154,3.753,12.111,.042,.043,.046,bulb);
    if(i%2===0)front(i*.154,3.753,12.072,.33,.33,amber);
  }

  // A real recessed room behind both panes. The shallow stage on the left
  // and the lounge on the right share the venue's coloured spotlights.
  box(0,.245,14.39,13.76,.39,3.82,ink);
  box(0,3.582,14.39,13.76,.26,3.82,ink);
  box(0,1.93,16.284,13.76,3.35,.14,grape);
  for(const x of [0,-6.76,6.76])box(x,1.975,14.39,.18,3.2,3.82,ink);
  const glass=new T.MeshBasicMaterial({map:print(512,256,(c,w,h)=>{
    c.fillStyle='#31396926';c.fillRect(0,0,w,h);
    c.transform(1,0,-.49,1,0,0);
    for(const x of [112,462]){
      c.fillStyle='#d6f9ff1c';c.fillRect(x,0,38,h);c.fillRect(x+48,0,9,h);
    }
  }),transparent:true,depthWrite:false});
  for(const s of [-1,1]){
    const x=s*3.76;
    const poster=sign(384,576,(c,w,h)=>flyer(c,w,h,s>0));
    box(1.469*s,1.742,12.429,.824,1.236,.079,ink);
    front(1.469*s,1.742,12.381,.75,1.126,poster);
    box(1.469*s,2.439,12.329,.47,.072,.194,ink);
    box(1.469*s,2.406,12.254,.402,.03,.053,bulb);
    front(1.469*s,2.311,12.201,1.18,1.01,amber);
    for(const j of [-1,1]){
      box(x+j*1.598,1.9,12.51,.133,1.887,.36,ink);
      box(x+j*.552,1.9,12.464,.048,1.694,.12,grape);
      box(x+j*.564,1.9,12.392,.012,1.694,.024,edge);
    }
    for(const y of [1.048,2.752])box(x,y,12.50,3.37,.138,.41,ink);
    box(x,.98,12.36,3.47,.07,.405,edge);
    for(let i=0;i<2;i++)box(x,2.625-.077*i,12.644,3.21,.046,.115,edge);
    front(x,1.9,12.39,3.16,1.696,glass);
    box(x,2.965,12.32,3.62,.048,.061,s>0?rose:mint);
    front(x,2.965,12.274,4.22,.94,s>0?pink:blue);
    for(const dx of [-1.32,1.32]){
      box(x+dx,1.891,16.187,.743,2.87,.118,ink);
      for(let i=0;i<4;i++)box(x+dx+i*.16-.24,1.91,16.104,.093,2.74,.08,edge);
      rod(x+dx,2.947,15.672,.122,.3,ink);
      rod(x+dx,2.79,15.672,.114,.026,dx>0?bulb:rose);
      front(x+dx,2.474,15.543,2.82,2.75,dx>0?amber:pink);
    }
    front(x,2.28,16.144,2.07,.574,s>0?name:poster);
    if(s>0){
      box(x,.637,15.08,4.18,.353,1.99,edge);
      for(const dx of [-1.68,1.68]){
        box(x+dx,1.39,14.86,.462,1.148,.54,ink);
        for(const y of [1.083,1.452])rod(x+dx,y,14.574,.162,.05,edge).rotation.x=turn;
      }
      rod(x,1.201,14.803,.393,.54,red).rotation.x=turn;
      rod(x,1.201,14.492,.391,.092,brass).rotation.x=turn;
      rod(x,1.201,14.435,.373,.044,ink).rotation.x=turn;
      box(x,1.201,14.406,.061,.362,.018,bulb).rotation.z=-.66;
      for(const side of [-1,1]){
        rod(x+side*.218,1.747,14.82,.189,.263,red);
        rod(x+side*.218,1.871,14.82,.199,.047,brass);
        rod(x+side*.756,1.438,14.814,.022,1.26,edge);
        rod(x+side*.756,2.037,14.814,.304,.037,brass).rotation.z=-side*.18;
      }
      front(x,1.853,15.605,4.19,3.66,pink);
    }else{
      box(x,.989,15.152,2.872,.44,.91,red);
      for(let i=-1;i<=1;i++)box(x+i*.918,1.503,15.487,.904,.68,.297,'#be4465').rotation.x=.11;
      for(const side of [-1,1]){
        box(x+side*1.325,1.316,15.092,.226,.436,1.048,red);
        box(x+side*.913,1.454,15.115,.487,.495,.139,side>0?brass:bulb).rotation.z=.21*side;
      }
      box(x,1.081,14.032,1.796,.11,.823,brass);
      for(const [i,m] of [mint,rose,bulb].entries())rod(x+.26*i,1.257,14.032,.066,.248,m);
      front(x,1.872,14.368,4.13,3.76,blue);
    }
  }
  // Pipework, queue ropes and the upper walkway frame the red door.
  box(0,4.487,12.222,13.76,.17,.806,ink);
  for(const y of [4.551,4.896,5.213])box(0,y,11.846,13.76,.049,.052,edge);
  for(let i=-18;i<=18;i++)box(i*.377,4.876,11.845,.033,.701,.036,grape);
  for(const side of [-1,1]){
    for(const x of [2.019,5.632,6.531]){
      box(x*side,3.74,12.41,.118,7.48,.196,ink);
      rod((x+.095)*side,3.746,12.34,.037,7.49,edge);
    }
    box(5.914*side,1.962,12.323,.105,2.191,.132,side>0?mint:rose);
    front(5.914*side,1.962,12.225,1.12,3.259,side>0?blue:pink);
    for(const x of [1.96,3.74,5.52]){
      rod(x*side,.455,11.923,.027,.909,edge);
      rod(x*side,.042,11.923,.154,.063,ink);
      rod(x*side,.897,11.923,.048,.052,brass);
      if(x!==1.96)cable([[x*side,.858,11.923],[(x-.89)*side,.536,11.917],[(x-1.78)*side,.858,11.923]],.021,red);
    }
    const x=side*6.219;
    shadow(x,.017,12.094,.928,.832);
    rod(x,.232,12.094,.253,.474,grape);
    rod(x,.459,12.094,.269,.055,edge);
    for(let i=-5;i<=5;i++){
      const stem=box(x+.053*i,.788+.094*Math.cos(i*3),12.066+.107*Math.sin(i),.101,.788,.061,i%2?'#38858c':'#1d545e');
      stem.rotation.z=-.133*i;
    }
  }
}
