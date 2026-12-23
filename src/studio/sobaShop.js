import * as T from 'three';
import { print } from './prints.js';
import { drinks } from './streetDrinks.js';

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
  ['かけそば','月見そば','山菜そば','きつね','天ぷら','かき揚げ','冷やし','麦茶'].forEach((name,i)=>{
    const x=128*i;
    fill(x+6,578,116,282,fade(576,288,'#ffa563','#ffebae','#ffdaa1'));
    disc(x+64,589,4,ink);
    [...name].forEach((ch,j)=>text(ch,x+64,642+47*j,43,ink,88));
    text('¥'+[420,520,570,530,720,620,550,150][i],x+64,844,34,'#a32e30',103,'sans-serif');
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
  fill(0,1172,512,364,fade(1172,364,'#ea5d2b','#ffb852','#ffe598','#ec8241','#86363a'));
  for(let y=1173;y<1536;y+=27)fill(0,y,512,2,'#9634344a');
  for(let x=0;x<512;x+=64)fill(x,1173,2,363,'#98313a46');
  fill(512,1172,512,364,fade(1172,364,'#393556','#685071','#cc7777'));
  for(let i=0;i<75;i++)fill(512+i*73%495,1173,5,363,'#2c275125');
}

export function buildSobaShop(kit){
  const {fixed,box,rod,cable,mesh,panel,shadow,lit,glow,turn}=kit;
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
  box(5,.55,-1.61,3.1,.9,.72,timber);
  box(5,1,-1.57,3.1,.052,.8,edge);
  for(let i=0;i<15;i++){
    const x=3.66+.192*i;
    if(i%5===1 || i===12){
      for(let j=0;j<5;j++)rod(x,1.444+j*.028,-1.817,.082,.021,ivory);
    }else{
      rod(x,1.52,-1.798,.055,.196,i%3?ink:timber);
      rod(x,1.529,-1.798,.056,.101,i%2?ivory:amber);
      rod(x,1.655,-1.798,.026,.096,ink);
      rod(x,1.702,-1.798,.032,.031,wine);
    }
  }
  for(const x of [4.07,4.68,5.39,5.9]){
    rod(x,1.137,-1.51,.2,.217,wall);
    rod(x,1.245,-1.51,.211,.024,edge);
    rod(x,1.274,-1.51,.049,.049,ink);
    for(const d of [-1,1])box(x+d*.218,1.179,-1.51,.087,.032,.04,ink);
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
  panel(4.93,1.72,.165,3.93,2.48,warm);
  panel(4.93,1.72,-.205,3.4,2.5,warm);
  // Timber bar, red lacquer stools and the house special, tsukimi soba.
  box(5,.41,.026,3.06,.82,.613,timber);
  for(let i=0;i<21;i++)box(3.542+i*.145,.436,.349,.074,.763,.04,cedar);
  box(5,.16,.372,3.05,.095,.04,ink);
  box(5,.857,.133,3.184,.086,.873,cedar);
  box(5,.902,.133,3.184,.02,.873,amber);
  box(5,.89,.57,3.186,.021,.008,timber);
  for(const x of [3.93,4.85,5.80]){
    rod(x,.065,.93,.176,.073,ink);
    rod(x,.27,.93,.046,.434,wall);
    rod(x,.48,.93,.21,.058,ink);
    rod(x,.534,.93,.208,.079,red);
    mesh(fixed,new T.TorusGeometry(.13,.011,5,16),edge,x,.211,.93).rotation.x=turn;
    shadow(x,.002,.93,.6,.59);
    box(x,.921,.249,.642,.015,.434,ink);
    mesh(fixed,new T.CylinderGeometry(.16,.08,.128,24),ivory,x,.995,.239);
    rod(x,1.058,.239,.161,.012,wine);
    rod(x,1.066,.239,.149,.007,timber);
    // Noodle curls, sliced scallions, nori and an egg.
    for(let j=0;j<5;j++){
      const noodle=mesh(fixed,new T.TorusGeometry(.068,.006,4,16,Math.PI*1.39),amber,
        x+Math.cos(j*6.88)*.038,1.074+j*.001,.24+Math.sin(j*6.88)*.041);
      noodle.rotation.set(turn,-.068,j*2.54);
    }
    const egg=mesh(fixed,new T.SphereGeometry(.061,12,8),ivory,x-.031,1.081,.229);
    egg.scale.set(1.1,.25,.92);
    mesh(fixed,new T.SphereGeometry(.034,12,8),amber,x-.036,1.092,.235).scale.y=.75;
    for(let j=0;j<7;j++)rod(x+.068+.032*Math.sin(j*3.6),1.083,.22+.031*Math.cos(j*2.31),.012,.014,'#639547');
    box(x+.031,1.099,.143,.091,.076,.009,ink,-.41).rotation.x=-.21;
    for(const d of [-1,1])box(x,.941,.425+d*.01,.32,.008,.008,ivory);
    if(x===4.85)continue; // Leave room for the can from the machine.
    rod(x+.235,.993,.215,.055,.126,edge);
    rod(x+.235,1.056,.215,.047,.004,timber);
  }
  for(const x of [4.389,5.336,6.198]){
    rod(x,1.012,.009,.048,.201,ink);
    rod(x,1.122,.009,.052,.033,wine);
    rod(x,.986,.009,.049,.071,ivory);
    rod(x+.131,1.014,.026,.066,.202,timber);
    for(let i=0;i<7;i++)box(x+.09+.013*i,1.18,.026,.009,.24,.011,ivory).rotation.z=(i-3)*.042;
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
