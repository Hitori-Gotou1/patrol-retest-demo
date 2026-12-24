import * as T from 'three';
import { print } from './prints.js';
import { drinks } from './streetDrinks.js';
import { dishes, seatX } from './sobaMenu.js';

const displayCans=[
  ...drinks.map(({label,color})=>[label,color]),['抹茶','#35895f'],
  ['COFFEE','#573655'],['水','#269faf'],['レモン','#ccac23'],['葡萄','#7649b9']
];

// All backlit signs, food tickets, lamps and the drink labels share one atlas.
function shopPrint(c) {
  const ink='#502039',paper='#fff2c8';
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function text(s,x,y,size,color,w,font='serif'){
    c.font='900 '+size+'px '+font;c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y,w);
  }
  function fade(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function disc(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  fill(0,0,1536,256,fade(0,256,'#ffad52','#fff6c4','#fff3bc','#ffb459'));
  for(const d of [9,19]){
    c.strokeStyle='#be5339';c.lineWidth=d===9?7:3;c.strokeRect(d,d,1536-d*2,256-d*2);
  }
  text('夜 鳴 き そ ば',768,186,172,ink,1164);
  for(const x of [103,1433]){
    disc(x,128,54,'#b83740');text('★',x,153,70,paper,84);
  }
  // Indigo shadows in the hem and small vertical weave marks on each flap.
  for(let i=0;i<6;i++){
    const x=i*256;
    fill(x,256,256,320,fade(256,320,'#631638','#cc2843','#cb2940','#9b203c'));
    for(let j=0;j<256;j+=3)fill(x+j,256,1,320,'#ffc59419');
    text('夜鳴きそば★'[i],x+128,474,161,paper,189);
    for(const y of [282,546])fill(x,y,256,5,'#ffa571ac');
    for(const j of [12,117,219])fill(x+j,256,9,320,'#67162e2f');
  }
  // The menu board is read up close from the bar seats.
  fill(0,576,1024,288,'#7a3026');
  const menu=[{jp:'かけそば',price:420},dishes[0],{jp:'山菜そば',price:570},
    dishes[2],dishes[1],{jp:'かき揚げ',price:620},{jp:'冷やし',price:550},{jp:'麦茶',price:150}];
  menu.forEach(({jp,price},i)=>{
    const x=128*i;
    fill(x+6,578,116,282,fade(576,288,'#ffa563','#ffebae','#ffdaa1'));
    disc(x+64,589,4,ink);
    [...jp].forEach((ch,j)=>text(ch,x+64,642+47*j,43,ink,88));
    text('¥'+price,x+64,844,34,'#a32e30',103,'sans-serif');
  });
  fill(1024,576,512,288,fade(576,288,'#9b1536','#ff5339','#ff9251','#ff4c30','#ac1a35'));
  for(let y=582;y<864;y+=13){
    fill(1024,y,512,2,'#81112eb3');fill(1024,y+2,512,1,'#ffcc78');
  }
  for(const x of [1152,1408])text('夜',x,775,132,'#69182e',116);
  for(const [i,[name,color]] of displayCans.entries()){
    const x=192*i;
    fill(x,864,192,112,color);
    fill(x,872,192,4,paper);fill(x,953,192,6,'#ffe2b6');
    for(const u of [48,144]) {
      text(name,x+u,928,33,'#ffffff',67,'sans-serif');
      text('FRESH',x+u,944,10,paper,52,'sans-serif');
      fill(x+u-36,864,8,112,'#d6faff60');
    }
  }
  fill(0,976,512,196,fade(976,196,'#bafaff','#51fffa','#6ebee7'));
  for(let i=0;i<23;i++)disc(i*239%493,984+i*137%177,2+i%8,'#f5ffff8a');
  text('SODA',256,1107,116,'#143e88',420,'sans-serif');
  text('★   C O L D    D R I N K S   ★',256,1147,25,'#144876',394,'sans-serif');
  fill(512,976,512,196,fade(976,196,'#0c2242','#18547c'));
  text('￥１２０',768,1072,88,'#aaffdd',428,'monospace');
  text('つめた〜い',768,1141,52,'#b7eafa',355,'sans-serif');
  // Fan grille and warm reflected light behind the opening.
  fill(1024,976,512,512,'#70758c');
  disc(1280,1232,231,'#1f203a');
  for(let i=0;i<5;i++){
    c.save();c.translate(1280,1232);c.rotate(i*Math.PI*.4);
    c.fillStyle='#43425e';c.beginPath();c.ellipse(0,-112,47,103,.32,0,Math.PI*2);c.fill();c.restore();
  }
  for(let r=27;r<231;r+=15){
    c.strokeStyle='#9690a0';c.lineWidth=3;c.beginPath();c.arc(1280,1232,r,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(1280,1232);c.rotate(i*Math.PI*.25);fill(-2,-228,4,225,'#868294');c.restore();
  }
  disc(1280,1232,33,'#9095ac');
  fill(0,1172,512,364,fade(1172,364,'#a33939','#fca760','#ffc06b','#ad513a','#58223a'));
  for(let y=1173;y<1536;y+=27)fill(0,y,512,2,'#9634344a');
  for(let x=0;x<512;x+=64)fill(x,1173,2,363,'#98313a46');
  fill(512,1172,512,364,fade(1172,364,'#393556','#685071','#cc7777'));
  for(let i=0;i<75;i++)fill(512+i*73%495,1173,5,363,'#2c275125');
}

// Small prints seen from the stools. One draw covers all three trays, wood,
// condiment labels, folded cloths, pot reflections and chopstick sleeves.
function counterPrints({mesh,fixed}){
  const cuts={};
  const map=print(1536,1024,c=>{
    const paper='#ffefc4',red='#b43736',navy='#312039';
    const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function text(s,x,y,size,color,w){
      c.font='900 '+size+'px serif';c.fillStyle=color;c.textAlign='center';c.fillText(s,x,y,w);
    }
    function cell(id,x,y,w,h,bg,draw){
      cuts[id]=[x,y,w,h];
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
      fill(0,0,w,h,bg);draw(w,h);c.restore();
    }
    // A warm pool of light on each run of cedar, interrupted by fine knots.
    cell('counter',0,0,1536,432,'#bf6537',(w,h)=>{
      for(const x of [254,700,1153]){
        const g=c.createRadialGradient(x,240,30,x,240,360);
        g.addColorStop(0,'#ffd38a');g.addColorStop(1,'#f0994a00');fill(0,0,w,h,g);
      }
      let seed=68;
      const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
      for(let i=0;i<820;i++){
        const x=rnd()*1840-304,y=rnd()*h,len=88+270*rnd();
        c.beginPath();c.moveTo(x,y);
        c.bezierCurveTo(x+len*.5,y+5-rnd()*10,x+len*.8,y-9+rnd()*18,x+len,y+3);
        c.lineWidth=.35+rnd()*1.35;c.strokeStyle=i%3?'#671b282b':'#ffe39654';c.stroke();
      }
      for(const y of [84,205,331]){
        fill(0,y,w,2,'#823d2c8f');fill(0,y+2,w,1.5,'#ffda9e7b');
      }
      fill(0,h-6,w,3,'#ffdd9d');
    });
    // Indigo seigaiha pattern on dark lacquer. The shallow inset makes the
    // dishes read separately from the cedar bar under the amber lamps.
    cell('tray',0,432,768,592,'#311d2d',(w,h)=>{
      for(let row=0;row<26;row++)for(let j=-1;j<=10;j++){
        const x=j*80+(row%2)*40,y=26*row;
        for(const r of [40,33,26,19,12]){
          c.beginPath();c.arc(x,y,r,Math.PI,2*Math.PI);
          c.fillStyle='#302034';c.fill();c.strokeStyle='#614052';c.lineWidth=2;c.stroke();
        }
      }
      const g=c.createLinearGradient(0,0,w,h);
      g.addColorStop(0,'#271830a8');g.addColorStop(.6,'#0f0b18a8');g.addColorStop(1,'#c973461e');
      fill(0,0,w,h,g);
      for(const n of [6,18,28]){
        c.strokeStyle=n===6?'#ca4837':n===18?'#f09e55':'#b8674f';
        c.lineWidth=n===6?12:2;c.strokeRect(n,n,w-2*n,h-2*n);
      }
    });
    cell('sleeve',768,432,512,112,paper,(w,h)=>{
      for(const x of [0,26,37])fill(x,0,x?4:18,h,red);
      fill(w-22,0,10,h,red);
      text('夜鳴きそば',253,80,71,navy,321);text('★',449,79,56,red,54);
    });
    cell('cloth',1280,432,256,448,'#ebe0c4',(w,h)=>{
      for(let k=0;k<w;k+=4)fill(k,0,1,h,'#78433822');
      for(let y=0;y<h;y+=6)fill(0,y,w,1,'#98584320');
      for(const y of [21,42,h-49,h-28])fill(0,y,w,8,'#576996');
      c.beginPath();c.arc(128,218,66,0,Math.PI*2);c.fillStyle=red;c.fill();
      text('夜',128,251,94,paper,110);
    });
    cell('steel',768,544,512,192,navy,(w,h)=>{
      const g=c.createLinearGradient(0,0,w,0);
      for(const [t,color] of [[0,'#573b51'],[.32,'#493543'],[.356,'#f7aaa0'],[.39,'#8b625b'],
        [.43,'#6b555d'],[.54,'#afa198'],[.566,'#ffe3b7'],[.59,'#a38c86'],[.68,'#563341'],[1,'#573b51']])
        g.addColorStop(t,color);
      fill(0,0,w,h,g);
      for(let i=0;i<h;i+=3)fill(0,i,w,1,'#ffe3b821');
      fill(0,0,w,6,'#ffdebc');fill(0,h-12,w,5,'#3b2534');
    });
    for(const [i,name] of ['七味','醤油','つゆ','生姜'].entries()){
      cell(name,768+128*i,736,128,288,i%2?'#f4c972':paper,(w,h)=>{
        const ink=i%2?navy:red;
        for(const y of [12,273])fill(0,y,w,4,ink);
        text('★',64,57,36,ink,76);
        text(name[0],64,142,85,ink,93);text(name[1],64,235,85,ink,93);
      });
    }
    for(let i=0;i<3;i++){
      cell('seat'+i,1280+85*i,880,85,144,navy,(w,h)=>{
        fill(0,6,w,h-12,red);text('0'+(i+1),42,96,62,paper,72);
      });
    }
  });
  const material=new T.MeshBasicMaterial({map});
  return (id,x,y,z,w,h,rx=0,geometry=new T.PlaneGeometry(w,h))=>{
    const [u,v,a,b]=cuts[id],uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(u+2+(a-4)*uv.getX(i))/1536,1-(v+b-2-(b-4)*uv.getY(i))/1024);
    const o=mesh(fixed,geometry,material,x,y,z);
    o.rotation.x=rx;
    return o;
  };
}

export function buildSobaShop(kit){
  const {fixed,box,rod,cable,mesh,panel,shadow,lit,glow,turn,up}=kit;
  const surface=counterPrints(kit);
  const ink='#241c32',wall='#554660',edge='#978699',timber='#813d34',red='#b02d3f';
  const amber=lit('#ee8537'),ivory=lit('#ffedbf'),cedar=lit('#b65a30');
  const blue=lit('#2a638f'),cold=lit('#a5faff'),wine=lit('#d84636');
  const warm=glow('#ff6d28',.45),ice=glow('#40dbff',.31);
  const paper=new T.MeshBasicMaterial({map:print(1536,1536,shopPrint)});
  function label(geo,u,v,w,h,x,y,z,ry=0){
    const uv=geo.attributes.uv;
    for(let k=0;k<uv.count;k++){
      uv.setXY(k,(u+1+(w-2)*uv.getX(k))/1536,1-(v+1+(h-2)*(1-uv.getY(k)))/1536);
    }
    const o=mesh(fixed,geo,paper,x,y,z);
    o.rotation.y=ry;return o;
  }
  function patch(x,y,z,w,h,u,v,tw,th,ry=0){
    return label(new T.PlaneGeometry(w,h),u,v,tw,th,x,y,z,ry);
  }
  function lamp(x,y,z){
    rod(x,y+.34,z,.009,.34,ink);
    const curve=[[.088,-.255],[.148,-.205],[.188,-.11],[.195,0],[.188,.11],[.148,.205],[.088,.255]];
    label(new T.LatheGeometry(curve.map(([a,b])=>new T.Vector2(a,b)),20),
      1024,576,512,288,x,y,z,-turn);
    for(const d of [-1,1])rod(x,y+.26*d,z,.104,.055,ink);
    panel(x,y,z+.2,1.12,1.18,warm);
  }

  // The counter is open to the street, with a real interior two metres deep.
  box(4.35,4.7,-2,5,3.8,4,wall);
  box(4.35,1.4,-3,5,2.8,2,ink);
  box(2.64,1.4,-1,1.58,2.8,2,ink);
  box(6.72,1.4,-1,.26,2.8,2,ink);
  box(5,.09,-.92,3.2,.18,2,wall);
  box(5,2.79,-1,3.27,.12,2,timber);
  patch(5,1.46,-1.985,3.18,2.59,0,1172,512,364);
  for(const [x,d] of [[3.45,1],[6.58,-1]]){
    patch(x,1.46,-1,2,2.59,0,1172,512,364,d*turn);
    box(x,1.39,0,.14,2.78,.17,timber);
    box(x,1.4,.09,.045,2.74,.02,cedar);
  }
  for(let i=0;i<11;i++)box(1.96+i*.134,1.33,.023,.039,2.66,.044,timber);
  for(const y of [.23,1.19,2.41])box(2.65,y,.056,1.51,.044,.038,red);
  box(5,2.21,-1.923,2.97,.826,.083,timber);
  patch(5,2.21,-1.876,2.88,.775,0,576,1024,288);
  for(const y of [1.015,1.4,1.765]){
    box(5,y,-1.806,3.13,.047,.32,cedar);
    box(5,y-.027,-1.65,3.12,.02,.023,timber);
  }
  // Panelling and iron drawer pulls below the kitchen worktop.
  box(5,.55,-1.61,3.1,.9,.72,ink);
  for(let i=0;i<6;i++){
    const x=3.735+.509*i;
    box(x,.532,-1.233,.487,.832,.029,timber);
    box(x,.803,-1.21,.429,.217,.018,cedar);
    box(x,.822,-1.18,.192,.028,.046,ink);
    box(x,.839,-1.18,.192,.006,.046,edge);
  }
  box(5,1,-1.57,3.1,.052,.8,edge);
  box(5,1.024,-1.166,3.1,.009,.013,ivory);
  // Different sizes and lip colours break up the long line of dishes.
  const stack=(x,y,z,r,count)=>{
    for(let i=0;i<count;i++){
      const cy=y+i*.029;
      mesh(fixed,new T.CylinderGeometry(r,.65*r,.061,16),ivory,x,cy+.031,z);
      rod(x,cy+.051,z,r,.009,i%3===2?wine:wall);
    }
  };
  for(const i of [1,4,8,9,13])stack(3.66+.192*i,1.424,-1.807,.084,i%3+4);
  for(const i of [0,2,3,5,6,7,10,11,12,14]){
    const x=3.66+.192*i,h=.14+.019*(i%4);
    rod(x,1.424+h/2,-1.798,.058,h,i%3===1?timber:ink);
    rod(x,1.49+h,-1.798,.026,.141,ink);
    rod(x,1.54+h,-1.798,.031,.031,wine);
    surface(['つゆ','醤油','生姜','七味'][i%4],x,1.507,-1.739,.075,.12);
  }
  // Stockpots, a ladle and two noodle baskets sit on a long black hob.
  box(5,1.055,-1.489,2.02,.055,.521,ink);
  for(const x of [4.311,5.584]){
    const h=x<5?.256:.187;
    surface('steel',x,1.083+h/2,-1.482,0,0,0,new T.CylinderGeometry(.209,.195,h,28)).rotation.y=Math.PI;
    rod(x,1.083+h,-1.482,.217,.012,edge);
    rod(x,1.091+h,-1.482,.204,.01,ink);
    for(const d of [-1,1])box(x+d*.232,1.04+h,-1.482,.095,.026,.044,ink);
    if(x<5){
      rod(x,1.103+h,-1.482,.215,.019,edge);
      rod(x,1.129+h,-1.482,.047,.035,ink);
    }else{
      rod(x+.109,1.34,-1.457,.015,.31,edge).rotation.z=-.482;
      rod(x+.164,1.445,-1.457,.021,.104,red).rotation.z=-.482;
    }
  }
  for(const x of [4.794,5.111]){
    rod(x,1.19,-1.494,.119,.212,wall);
    for(let i=0;i<6;i++)rod(x,1.106+i*.036,-1.494,.121,.009,edge);
    rod(x,1.301,-1.494,.125,.012,ivory);
    rod(x,1.309,-1.494,.115,.008,ink);
    rod(x+.127,1.332,-1.494,.014,.274,cedar).rotation.z=-.207;
  }
  for(const x of [3.711,6.231]){
    stack(x,1.027,-1.45,.135,6);
    stack(x+(x<5?.185:-.185),1.027,-1.3,.087,3);
  }
  for(const x of [3.8,5.03,6.19]){
    rod(x,2.562,-.94,.008,.39,ink);
    mesh(fixed,new T.CylinderGeometry(.047,.167,.117,12),timber,x,2.367,-.94);
    rod(x,2.304,-.94,.154,.013,ivory);
    panel(x,2.28,-.739,.87,.94,warm);
  }
  // Backlit enamel marquee, eaves and folded noren.
  box(4.35,3.17,.16,5,.78,.38,ink);
  box(4.35,3.17,.385,4.79,.764,.08,red);
  patch(4.35,3.17,.428,4.65,.691,0,0,1536,256);
  panel(4.35,3.15,.47,6,1.93,warm);
  box(4.35,3.596,.327,4.99,.096,.74,ink);
  for(let j=0;j<42;j++)box(1.904+j*.119,3.66,.329,.054,.072,.747,wall);
  box(4.35,2.743,.387,4.99,.128,1.08,ink);
  box(4.35,2.662,.894,4.96,.036,.05,amber);
  box(4.35,2.724,.94,4.98,.044,.032,timber);
  box(4.98,2.59,.394,3.47,.039,.041,cedar);
  for(let i=0;i<6;i++){
    const g=new T.PlaneGeometry(.511,.608,14,5);
    const pos=g.attributes.position;
    for(let k=0;k<pos.count;k++){
      const px=pos.getX(k),py=pos.getY(k);
      pos.setZ(k,.017*Math.cos(34*px+i)+(.29-py)*.062);
      pos.setY(k,py+.009*Math.sin(px*7+i));
    }
    const x=3.677+i*.526;
    label(g,i*256,256,256,320,x,2.242,.408);
    for(const s of [-1,1])box(x+.18*s,2.559,.392,.047,.117,.034,wine);
  }
  for(const x of [3.316,6.631])lamp(x,2.138,.683);
  panel(4.93,1.82,-.784,3.44,1.96,glow('#ff6d28',.18));
  // Lacquer trays on the cedar bar. Keep the right-hand side of each
  // tray clear for a drink and the middle clear for the separate bowls.
  box(5,.41,.026,3.06,.82,.613,timber);
  for(let i=0;i<21;i++)box(3.542+i*.145,.436,.349,.074,.763,.04,cedar);
  box(5,.16,.372,3.05,.095,.04,ink);
  box(5,.857,.133,3.184,.086,.873,cedar);
  box(5,.901,.133,3.184,.02,.873,timber);
  surface('counter',5,.912,.133,3.184,.873,up);
  box(5,.904,.57,3.186,.005,.008,amber);
  box(5,.83,.57,3.186,.012,.008,timber);
  for(const [index,x] of seatX.entries()){
    rod(x,.065,.93,.176,.073,ink);
    rod(x,.27,.93,.046,.434,wall);
    rod(x,.48,.93,.21,.058,ink);
    rod(x,.534,.93,.208,.079,red);
    rod(x,.52,.93,.21,.006,amber);
    mesh(fixed,new T.TorusGeometry(.178,.004,5,24),wine,x,.574,.93).rotation.x=turn;
    mesh(fixed,new T.TorusGeometry(.13,.011,5,16),edge,x,.211,.93).rotation.x=turn;
    shadow(x,.002,.93,.6,.59);
    shadow(x,.905,.246,.978,.738);
    box(x,.922,.254,.728,.018,.555,ink);
    surface('tray',x,.932,.254,.726,.553,up);
    for(const d of [-1,1]){
      box(x,.938,.254+d*.277,.737,.016,.009,red);
      box(x+d*.364,.938,.254,.009,.016,.553,red);
      box(x,.946,.254+d*.277,.724,.002,.004,wine);
      box(x+d*.364,.946,.254,.004,.002,.553,wine);
    }
    // A folded tenugui and a vermilion chopstick rest.
    box(x-.255,.938,.21,.104,.011,.203,ivory);
    box(x-.255,.946,.21,.099,.005,.196,ivory);
    surface('cloth',x-.255,.949,.21,.099,.196,up);
    box(x-.139,.94,.465,.034,.015,.06,wine);
    for(const d of [-1,1]){
      box(x-.139,.948,.465+d*.026,.034,.007,.008,amber);
      box(x-.018,.954,.465+d*.011,.398,.01,.01,ivory);
      box(x-.018,.953,.465+d*.011+.004,.398,.003,.003,amber);
    }
    box(x+.077,.954,.465,.211,.016,.046,ivory);
    surface('sleeve',x+.077,.963,.465,.211,.046,up);
    surface('seat'+index,x,.865,.574,.057,.065);
  }
  // Short labelled jars, bamboo holders and the chopsticks behind each set.
  for(const [n,x] of [4.39,5.332,6.254].entries()){
    const seasoning=n===1?'七味':'醤油';
    shadow(x,.906,-.065,.39,.202);
    rod(x-.074,.997,-.07,.05,.17,ink);
    rod(x-.074,1.087,-.07,.054,.03,wine);
    rod(x-.074,1.11,-.07,.027,.017,red);
    box(x-.107,1.093,-.07,.084,.011,.025,red);
    surface(seasoning,x-.074,.994,-.018,.053,.109);
    rod(x+.065,1.007,-.066,.06,.19,timber);
    rod(x+.065,1.104,-.066,.063,.009,amber);
    rod(x+.065,1.11,-.066,.055,.005,ink);
    for(let i=0;i<8;i++){
      const stick=box(x+.023+.012*i,1.17,-.077+.022*(i%2),.009,.199+.009*(i%3),.011,i%3?ivory:amber);
      stick.rotation.z=(3.5-i)*.056;
    }
  }

  // Soda dispenser. The window is recessed so the cans and keys have
  // distinct silhouettes even when viewed almost parallel to the wall.
  const vx=2.63;
  box(vx,1.039,.442,1.24,1.983,.724,blue);
  box(vx,1.024,.818,1.193,1.924,.031,ink);
  box(vx,.53,.832,1.155,.872,.045,blue);
  for(const x of [2.122,3.135])box(x,.054,.455,.159,.108,.65,ink);
  for(const s of [-1,1])box(vx+s*.591,1.023,.836,.039,1.955,.077,blue);
  patch(2.005,1.525,.443,.641,.244,0,976,512,196,-turn);
  box(vx,1.493,.836,1.115,.934,.012,cold);
  for(let i=0;i<3;i++){
    const y=1.097+i*.315;
    box(vx,y-.014,.896,1.112,.09,.102,ink);
    box(vx,y+.032,.896,1.113,.008,.099,ivory);
    for(let j=0;j<8;j++){
      const x=vx+(j-3.5)*.136, index=(j+i*3)%8;
      label(new T.CylinderGeometry(.044,.043,.172,12),192*index,864,192,112,x,y+.134,.895,-turn);
      rod(x,y+.223,.895,.041,.009,ivory);
      rod(x,y+.045,.895,.041,.01,edge);
      box(x,y-.014,.95,.085,.038,.011,blue);
      box(x,y-.014,.958,.066,.017,.007,i===0&&j%4===1?wine:cold);
    }
  }
  patch(2.447,.735,.856,.685,.26,0,976,512,196);
  box(3.005,.713,.862,.272,.394,.026,ink);
  patch(3.005,.827,.878,.236,.09,512,976,512,196);
  rod(3.055,.697,.887,.044,.035,edge).rotation.x=turn;
  box(3.055,.697,.906,.008,.055,.006,ink);
  box(2.943,.698,.89,.091,.042,.063,wine);
  box(3.005,.585,.876,.206,.03,.027,wall);
  box(vx,.334,.858,.87,.237,.036,ink);
  box(vx,.334,.883,.777,.159,.024,wall);
  box(vx,.434,.892,.851,.019,.041,cold);
  for(let j=0;j<31;j++)box(2.238+j*.026,.159,.855,.013,.05,.005,ink);
  panel(vx,1.49,.977,1.93,1.77,ice);
  shadow(vx,.003,.51,1.72,1.72);

  // Apartments above the stall. The side windows face down the lane.
  for(let i=0;i<8;i++)box(4.35,3.876+.335*i,.005,4.99,.012,.014,ink);
  for(const x of [2.02,4.35,6.68])box(x,5.007,.034,.095,2.712,.063,ink);
  for(let i=0;i<4;i++){
    const x=2.604+i*1.159;
    patch(x,5.071,.062,1.031,1.66,i===1||i===2?0:512,1172,512,364);
    for(const s of [-1,0,1]){
      box(x+.518*s,5.071,.092,.048,1.75,.061,ink);
      box(x,5.071+.841*s,.094,1.038,.04,.063,ink);
    }
    box(x,5.597,.096,1.038,.028,.054,ink);
  }
  box(4.35,4.112,.327,4.99,.162,.73,ink);
  for(let i=0;i<36;i++)box(1.93+i*.138,4.578,.679,.024,.835,.024,ink);
  for(const y of [4.911,5.017])box(4.35,y,.682,4.99,.038,.038,ink);
  box(4.35,6.516,-1.85,5,.164,4.368,ink);
  box(4.35,6.422,.232,5,.035,.04,edge);
  function cooler(x,y,z,side){
    box(x,y,z,side?.28:.83,.56,side?.83:.28,edge);
    patch(x-(side?.145:.09),y,z+(side?-.09:.145),.532,.532,1024,976,512,512,side?-turn:0);
    for(let j=0;j<6;j++)box(x+(side?-.146:.302),y-.168+j*.065,z+(side?.302:.146),
      side?.018:.131,.021,side?.131:.018,wall);
  }
  cooler(2.774,4.495,.369,false);
  cooler(5.806,4.495,.369,false);
  // Lateral return, vents, timber lattice and an illuminated side sign.
  for(const z of [-.23,-2.093,-3.77]){
    box(1.824,3.2,z,.071,6.4,.09,wall);
    rod(1.752,3.22,z+.091,.032,6.44,ink);
    for(let i=0;i<6;i++)rod(1.752,.56+i,z+.091,.042,.057,edge);
  }
  for(const z of [-1.113,-2.998]){
    for(const y of [1.66,4.982]){
      patch(1.843,y,z,1.448,1.241,y>4?512:0,1172,512,364,-turn);
      for(let j=0;j<8;j++)box(1.815,y,z-.7+j*.2,.041,1.292,.031,timber);
      for(const s of [-1,0,1])box(1.808,y+s*.62,z,.066,.057,1.483,timber);
    }
    box(1.69,2.367,z,.447,.078,1.51,wall).rotation.z=.13;
    cooler(1.687,3.493,z,true);
    panel(1.7,1.6,z,2.4,2.44,warm,-turn);
  }
  box(1.809,2.769,-1.975,.134,.611,3.58,red);
  patch(1.736,2.769,-1.975,3.498,.543,0,0,1536,256,-turn);
  cable([[1.763,4.15,-.1],[1.76,3.88,-.97],[1.79,3.98,-2.1],[1.77,3.76,-3],[1.77,3.88,-3.98]],.012);
}
