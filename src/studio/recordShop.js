import * as T from 'three';
import { print } from './prints.js';
import { records } from './recordCatalog.js';

// The same sleeve is seen in the crate, on the wall and above the stylus.
// Keep just the source images between visits, never the GPU resources.
let pending, covers=[];
export async function prepare(){
  pending??=Promise.all(records.map(async record=>{
    try{
      const image=new Image();
      image.src=record.cover;
      await image.decode();
      return image;
    }catch{ return null; }
  }));
  covers=await pending;
}

// Keep all the lettering, LP jackets and lit interiors on one sheet so
// the opaque prints batch together, including those around the corner.
function shopPrints({panel}){
  const cuts={};
  const map=print(2048,1024,c=>{
    function tile(name,x,y,w,h,bg,draw){
      cuts[name]=[x,y,w,h];
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
      const g=c.createLinearGradient(0,0,0,h);
      bg.forEach((color,i)=>g.addColorStop(i/(bg.length-1),color));
      rect(0,0,w,h,g);draw?.();c.restore();
    }
    function rect(x,y,w,h,color){
      c.fillStyle=color;c.fillRect(x,y,w,h);
    }
    function disc(x,y,r,color){
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    }
    const cream='#fff0c4',rose='#ff6586',ink='#18152f';
    function text(s,x,y,size,w,color=cream,family='sans-serif'){
      c.font='900 '+size+'px '+family;c.fillStyle=color;
      c.textAlign='center';c.fillText(s,x,y,w);
    }
    tile('name',0,0,1280,256,['#371531','#65203e','#29142d'],()=>{
      c.shadowBlur=23;c.shadowColor='#ff0247';
      for(const [w,color] of [[18,'#f12665'],[5,'#ffaba6']]){
        c.strokeStyle=color;c.lineWidth=w;c.strokeRect(20,18,1240,220);
      }
      c.translate(750,0);c.transform(1,0,-.08,1,0,0);
      text('B-SIDE',7,194,202,860,'#f42467');
      text('B-SIDE',1,186,202,860,'#ffe4b9');
      text('S H I M O K I T A Z A W A    •    R E C O R D S',0,222,25,796);
    });
    tile('flag',1280,0,128,512,['#bb2459','#fa496e','#ca154c'],()=>{
      c.strokeStyle='#ffc699';c.lineWidth=3;c.strokeRect(7,7,114,498);
      for(let i=0;i<4;i++)text('レコード'[i],64,111+119*i,100,105);
    });
    tile('sale',1408,0,256,384,['#28213a','#151633'],()=>{
      text('★  USED  ★',128,49,28,208);text('LP',128,161,133,204);
      text('SALE',128,242,80,221,rose);text('3枚  ¥1,000',128,318,40,228);
      for(const y of [266,343]) rect(21,y,214,3,cream);
    });
    tile('vinyl',1664,0,384,384,['#352145','#15172d'],()=>{
      for(let r=184;r>63;r-=6){
        disc(192,192,r,r%5?'#44305a':'#653858');disc(192,192,r-2,ink);
      }
      c.translate(192,192);
      for(let i=0;i<2;i++){
        c.beginPath();c.moveTo(0,0);c.arc(0,0,184,.28,.72);
        c.fillStyle='#ffd6bc42';c.fill();c.rotate(Math.PI);
      }
      disc(0,0,62,rose);disc(0,0,14,ink);text('SIDE B',0,-23,19,72);
    });
    tile('open',1408,384,320,128,['#481c3b','#30152d'],()=>{
      c.shadowBlur=14;c.shadowColor='#fa115c';text('OPEN',160,98,96,272);
    });
    tile('new',1728,384,320,128,['#ffce74','#ff8a59'],()=>{
      text('新 入 荷',160,84,65,285,ink);rect(22,99,276,3,ink);
    });
    tile('back',0,256,1280,256,['#d56d4d','#ffe3a1','#ffb156','#9c3d47','#491d32'],()=>{
      for(let i=0;i<48;i++)rect(i*27,0,2,256,'#94341b28');
    });
    // Each jacket has its own ink, artwork, Japanese obi and catalogue number.
    const albums=['夜の街','波 音','終 電','水 星','MONO','日曜日','Loop','月 明'];
    albums.forEach((title,i)=>{
      const [base,col]=[
        ['#262550','#ff627d'],['#127799','#ffdd98'],['#963544','#ffc75c'],['#ffd6a1','#253c77'],
        ['#272032','#f1c587'],['#ffc148','#fb5046'],['#a04572','#c9eee0'],['#284575','#95dfef']
      ][i];
      tile(i,i*256,512,256,256,[base,base],()=>{
        disc(143,122,90,col);
        if(i%4===0){
          for(let j=0;j<17;j++){
            const y=115+34*Math.sin(j*31.7);
            rect(10+j*16,y,17,200,base);
            for(let k=0;k<6;k++)if((j+2*k)%3)rect(14+j*16,y+9+k*13,6,3,col);
          }
        }else if(i%4===1){
          for(let j=0;j<11;j++)rect(12,102+j*11,244,1+j,base);
        }else if(i===2){
          rect(28,104,228,94,ink);
          for(let k=0;k<6;k++)rect(48+k*38,117,30,33,cream);
          rect(28,159,228,7,rose);
        }else if(i%4===2){
          for(let r=74;r>0;r-=16)disc(143,122,r,r%32>16?col:base);
        }else{
          disc(112,94,78,base);
          for(let j=0;j<22;j++)disc(40+j*9,106+77*Math.sin(j*12),2,col);
        }
        rect(10,0,24,256,i%2?rose:cream);
        for(let j=0;j<9;j++)rect(14,28+6*j,13,3,ink);
        rect(34,205,222,51,base);
        text(title,145,241,42,188,col);text('BS–0'+(10+i),76,19,12,68,col);
      });
    });
    tile('spines',0,768,512,256,[ink,ink],()=>{
      for(let j=0;j<79;j++){
        const x=6.5*j;
        rect(x,8+6*Math.cos(j),5,250,[rose,cream,'#724779','#51afba','#da9842'][Math.floor(j*7.34)%5]);
        rect(x,49,5,39,ink);rect(x,192,5,13,cream);
      }
    });
    for(let j=0;j<2;j++)tile('pane'+j,512+j*512,768,512,256,j?
      ['#432448','#ff965f','#ffc688','#ae4964']:['#191835','#414479','#262a56'],()=>{
      for(let i=0;i<48;i++)rect(i*10.9,0,4,256,'#36134823');
      for(let i=0;i<5;i++)rect(0,15+i*9,512,4,'#29173270');
      c.transform(1,0,-.62,1,0,0);
      rect(313,0,64,256,'#fcf3e01c');rect(392,0,21,256,'#fcf3e01c');
    });
    tile('fan',1536,768,384,256,['#797093','#53476f'],()=>{
      disc(245,128,112,ink);
      for(let i=0;i<17;i++)rect(119,18+13*i,239,5,'#78688d');
      rect(13,36,82,22,ink);rect(15,68,45,8,rose);
    });
  });
  const mat=new T.MeshBasicMaterial({map});
  const art=(id,x,y,z,w,h,ry=0,rx=0)=>{
    const obj=panel(x,y,z,w,h,mat,ry,rx);
    if(id==='vinyl')obj.geometry=new T.CircleGeometry(w/2,48);
    const [u,v,a,b]=cuts[id],uv=obj.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(u+2+uv.getX(i)*(a-4))/2048,1-(v+b-2-uv.getY(i)*(b-4))/1024);
    return obj;
  };
  const jackets=records.map((_,i)=>new T.MeshBasicMaterial({
    side:T.DoubleSide,
    map:print(640,640,c=>{
      if(covers[i]){
        try{ c.drawImage(covers[i],0,0);return; }
        catch{ /* Draw the corresponding atlas jacket below. */ }
      }
      c.drawImage(map.image,i*256,512,256,256,0,0,640,640);
    })
  }));
  return {art,jackets};
}

// Sign glass, the warm planks, a pair of fabric monitors and the entrance mat.
function fixtures({panel}){
  const cuts={};
  const map=print(1536,1024,c=>{
    const dark='#21172c',cream='#fff1c5',pink='#ff8195';
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const disc=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
    function label(text,x,y,size,w,color=cream){
      c.font='900 '+size+'px sans-serif';c.textAlign='center';c.fillStyle=color;
      c.fillText(text,x,y,w);
    }
    function cell(id,x,y,w,h,fill,draw){
      cuts[id]=[x,y,w,h];
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
      rect(0,0,w,h,fill);draw(w,h);c.restore();
    }
    cell('floor',0,0,1024,800,'#552638',(w,h)=>{
      let n=386;
      const rand=()=> (n=n*16807%2147483647)/2147483647;
      for(let y=0;y<h;y+=40){
        for(let x=-310*rand();x<w;x+=342){
          rect(x,y,340,38,'hsl('+(13+rand()*7)+' 48% '+(41+rand()*11)+'%)');
          rect(x,y,340,2,'#ffd08c5e');
          for(let j=0;j<48;j++)rect(x+210*rand(),y+40*rand(),130*rand(),1,
            j%3?'#ffd38924':'#56213f52');
          for(const corner of [x+6,x+334])for(const line of [y+5,y+31])disc(corner,line,1.4,'#371729a8');
        }
      }
      const edge=c.createRadialGradient(530,430,115,530,430,556);
      edge.addColorStop(0,'#ffc2660c');edge.addColorStop(.8,'#48152651');edge.addColorStop(1,'#210e248a');
      rect(0,0,w,h,edge);
      for(const x of [330,520,710]){
        const g=c.createRadialGradient(x,190,0,x,190,214);
        g.addColorStop(0,'#ffac5eba');g.addColorStop(1,'#ffa26200');
        rect(0,0,w,h,g);
      }
    });
    cell('staff',0,800,1536,224,'#2d162c',(w,h)=>{
      c.shadowColor='#ff3f76';c.shadowBlur=23;
      for(const pad of [9,19]){
        c.strokeStyle=pad===9?'#f46c8b':'#ffc591';c.lineWidth=4;
        c.strokeRect(pad,pad,w-2*pad,h-2*pad);
      }
      label('B-SIDE',335,153,124,505);
      rect(613,48,4,128,pink);
      label('STAFF PICKS',1055,132,107,789,pink);
      label('★   今  月  の  お  す  す  め   ★',1055,178,34,715);
    });
    cell('monitor',1024,0,256,464,'#2b1929',(w,h)=>{
      for(const [x,y,r] of [[128,100,53],[128,298,111]]){
        for(const [size,color] of [[1,'#b37150'],[.94,dark],[.85,'#875148'],[.81,'#171629'],[.71,'#463040'],[.3,'#151322']])
          disc(x,y,r*size,color);
      }
      rect(90,425,76,22,'#ffc984');label('STEREO',128,442,18,65,dark);
      for(let j=2;j<w;j+=5)rect(j,0,2,h,'#ffbc8940');
      for(let j=2;j<h;j+=6)rect(0,j,w,2,'#ffd9a724');
    });
    cell('ticket',1280,0,256,464,'#fff3be',()=>{
      rect(7,6,242,452,'#fcdaa0');
      label('B-SIDE',128,65,55,220,dark);
      label('LISTENING BOOTH',128,98,22,219,dark);
      for(let x=18;x<240;x+=16)rect(x,126,10,3,dark);
      for(const [j,song] of records.entries()){
        label('0'+(j+1)+'    '+song.title,128,179+60*j,28,210,dark);
      }
      for(let x=18;x<240;x+=16)rect(x,340,10,3,dark);
      for(let j=0;j<44;j++)rect(24+j*4.7,379,j%3===0?4:2,46,dark);
    });
    cell('mat',1024,464,512,224,'#562337',(w,h)=>{
      rect(12,14,488,196,'#c34a50');rect(16,18,480,188,'#772638');
      label('B-SIDE',256,133,112,436);label('S H I M O K I T A Z A W A',256,185,23,390);
      for(let i=0;i<h;i+=5)rect(0,i,w,2,'#2b17263b');
    });
    for(const [i,text] of ['LISTENING','EXIT  ↗'].entries()){
      cell(i?'exit':'listening',1024+256*i,688,256,112,dark,()=>{
        c.shadowBlur=12;c.shadowColor=i?'#27c2b2':'#ff2063';
        c.strokeStyle=i?'#98f3cd':pink;c.lineWidth=4;c.strokeRect(7,7,242,98);
        label(text,128,i?77:73,i?61:45,215,i?'#c2fff1':cream);
      });
    }
  });
  const mat=new T.MeshBasicMaterial({map});
  return (key,x,y,z,w,h,ry=0,rx=0)=>{
    const plane=panel(x,y,z,w,h,mat,ry,rx);
    const [u,v,a,b]=cuts[key],uv=plane.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(u+2+uv.getX(i)*(a-4))/1536,1-(v+b-2-uv.getY(i)*(b-4))/1024);
  };
}

export function buildRecordShop(kit,scene){
  const {fixed,box,panel,mesh,rod,lit,glow,shadow,turn,up}=kit;
  const {art,jackets}=shopPrints(kit), fixture=fixtures(kit), x=-4.35;
  const ink='#191629',blue='#393966',metal='#746780',trim='#58475b';
  const wood='#974848',cherry='#66273a',brass='#db8555';
  const bulb=lit('#fff3be'),pink=lit('#ff6987'),gold=lit('#ffbe72');
  const halo=glow('#ff993b',.4),rose=glow('#ff2663',.42);

  // The shop and pavement use the same space. Leave the threshold low
  // enough to walk across it from the street without a camera jump.
  box(x,4.55,-2,5,3.94,4,blue);
  box(x,6.54,-2,5.1,.12,4.16,ink);
  box(x,.007,-2,4.98,.02,4,wood);
  fixture('floor',x,.02,-2,4.974,4,0,up);
  fixture('mat',-5.09,.024,-.432,1.21,.58,0,up);
  box(-5.09,.022,0,1.42,.034,.054,brass);
  box(x,1.29,-3.92,4.99,2.58,.15,ink);
  art('back',x,1.303,-3.83,4.8,2.55);
  for(const s of [-1,1]){
    box(x+2.41*s,1.29,-2,.18,2.58,4,cherry);
    art('back',x+2.305*s,1.3,-1.96,3.82,2.53,-s*turn);
  }
  // The feature wall. Individual walnut cases, flanking loudspeakers and
  // a low row of eight open compartments full of records.
  box(x,.528,-3.64,4.61,1,.436,cherry);
  for(let i=0;i<8;i++){
    const a=x+(i-3.5)*.55;
    for(const y of [.319,.769])art('spines',a,y,-3.407,.517,.393);
    box(a-.275,.55,-3.398,.027,.901,.053,brass);
    box(a,.544,-3.373,.103,.035,.012,bulb);
  }
  for(const y of [.086,.544,1.019])box(x,y,-3.604,4.64,.052,.493,wood);
  box(x,.977,-3.381,4.439,.018,.025,gold);
  for(const s of [-1,1]){
    const a=x+1.756*s;
    box(a,1.612,-3.635,.62,1.119,.413,wood);
    fixture('monitor',a,1.61,-3.422,.583,1.076);
  }
  for(let i=0;i<3;i++){
    const a=x+(i-1)*.87;
    box(a,1.46,-3.63,.851,.857,.331,ink);
    box(a,1.46,-3.444,.809,.809,.048,brass);
    panel(a,1.46,-3.41,.78,.78,jackets[i]);
    box(a,1.054,-3.377,.801,.018,.035,bulb);
    box(a,1.882,-3.41,.842,.025,.109,wood);
  }
  box(x,2.128,-3.671,2.773,.423,.239,ink);
  fixture('staff',x,2.128,-3.543,2.733,.398);
  panel(x,2.129,-3.518,3.319,.639,rose);
  // Right-hand catalogue shelves. Narrow dividers and lip rails hold
  // the jackets in place. Centre the lower bins between the uprights.
  box(-2.223,.365,-1.996,.386,.694,3.55,cherry);
  for(let j=0;j<6;j++){
    const z=-3.365+.541*j;
    art('spines',-2.428,.389,z,.516,.471,-turn);
    box(-2.438,.37,z-.27,.04,.558,.023,brass);
  }
  for(const [row,y] of [.711,1.242,1.773].entries()){
    box(-2.259,y,-1.99,.432,.063,3.514,wood);
    box(-2.461,y+.029,-1.99,.04,.023,3.5,gold);
    for(let i=0;i<7;i++){
      const z=-3.451+i*.488;
      box(-2.211,y+.251,z,.137,.442,.45,ink);
      art((i+2*row+3)%8,-2.312,y+.256,z,.436,.436,-turn,-.109);
    }
  }
  // Listening station above the turntable. The current sleeve stays separate
  // from the static batch so changing records only swaps one material.
  box(-6.643,1.57,-1.9,.024,.796,.792,ink);
  box(-6.613,1.57,-1.9,.032,.748,.748,brass);
  const sleeve=panel(-6.58,1.57,-1.9,.72,.72,jackets[0],turn,0,scene);
  box(-6.58,1.197,-1.9,.128,.029,.817,wood);
  box(-6.61,2.106,-1.9,.08,.242,.731,ink);
  fixture('listening',-6.558,2.106,-1.9,.706,.221,turn);
  panel(-6.553,2.106,-1.9,.981,.384,rose,turn);
  fixture('ticket',-6.642,1.526,-2.508,.291,.51,turn);
  for(const z of [-1.275,-2.49]){
    box(-6.511,2.309,z,.303,.061,.084,metal);
    rod(-6.371,2.255,z,.074,.129,ink);
    rod(-6.371,2.184,z,.064,.024,bulb);
    panel(-6.274,2.17,z,.488,.448,halo,turn);
  }
  // A set of over-ear headphones hangs on the left peg.
  rod(-6.54,1.767,-1.277,.026,.21,brass).rotation.z=turn;
  mesh(fixed,new T.TorusGeometry(.135,.017,7,24,Math.PI),ink,-6.485,1.636,-1.277).rotation.y=turn;
  for(const s of [-1,1]){
    const z=-1.277+s*.135;
    box(-6.485,1.58,z,.034,.127,.024,metal);
    rod(-6.485,1.481,z,.094,.072,ink).rotation.x=turn;
    rod(-6.485,1.481,z+.04*s,.07,.014,brass).rotation.x=turn;
  }
  // Track lighting over the aisles, with a line of downlights aimed
  // towards the display and striped ceiling boards behind them.
  for(let i=0;i<14;i++)box(x,2.572,-.18-.274*i,4.65,.027,.248,i%2?wood:cherry);
  for(const z of [-2.911,-1.089]){
    box(x,2.524,z,4.516,.066,.069,ink);
    for(const i of [-2,-1,0,1,2]){
      const a=x+.87*i;
      rod(a,2.414,z,.093,.175,ink);
      rod(a,2.325,z,.089,.034,bulb);
      panel(a,2.298,z+.101,.622,.582,halo);
      panel(a,2.298,z-.101,.622,.582,halo,Math.PI);
    }
  }
  for(const a of [x-2.36,-5.81,-4.37,x+2.36])box(a,1.307,-.006,.095,2.614,.124,ink);
  for(const a of [-5.41,-4.77])rod(a,2.398,-.059,.009,.388,ink);
  box(-5.09,2.18,-.059,.747,.315,.065,ink);
  art('open',-5.09,2.18,-.02,.71,.28);
  fixture('exit',-5.09,2.18,-.095,.71,.28,Math.PI);
  // Double-fronted display by the shop window.
  box(-3.05,.804,-.78,1.565,1.556,.353,cherry);
  for(let j=0;j<3;j++){
    const y=.082+j*.503;
    box(-3.05,y,-.78,1.58,.051,.71,wood);
    for(const s of [-1,1]){
      box(-3.05,y+.028,-.78+s*.336,1.54,.022,.023,brass);
      for(let i=0;i<3;i++)art((i+3*j+(s>0?2:5))%8,-3.538+.488*i,y+.249,-.78+s*.267,.425,.425,s>0?0:Math.PI,-.092);
    }
  }
  box(-3.05,1.59,-.78,1.58,.052,.71,brass);
  // Striped valance, enamel box and a round LP that breaks the silhouette.
  box(x,3.18,.089,4.97,1,.22,ink);
  art('name',x,3.18,.204,4.91,.948);
  panel(x,3.16,.224,6.3,2,rose);
  mesh(fixed,new T.CylinderGeometry(.72,.72,.105,48),gold,-6.02,3.37,.28).rotation.x=turn;
  art('vinyl',-6.02,3.37,.34,1.371,1.371);
  for(let i=0;i<20;i++){
    const a=x+(i-9.5)*.25;
    box(a,2.598,.41,.249,.072,.83,i%2?cherry:'#c7395e').rotation.x=.267;
  }
  box(x,2.41,.799,5,.154,.061,cherry);
  box(x,2.334,.8,5,.025,.068,bulb);
  panel(x,2.294,.84,6.15,.77,halo);
  // The blade sign sits over the corner, above head height.
  for(const y of [2.98,4.64])box(-1.91,y,-.14,.94,.077,.09,ink);
  box(-1.615,3.81,-.029,.54,2,.19,ink);
  art('flag',-1.615,3.81,.073,.478,1.921);
  art('flag',-1.615,3.81,-.133,.478,1.921,Math.PI);
  panel(-1.615,3.81,.097,1.56,3.5,rose);

  // Browsing bin: three rows of jackets with staggered category dividers.
  const bx=-3.5;
  shadow(bx,0,.48,2.22,1.23);
  box(bx,.391,.48,1.358,.77,.703,ink);
  art('spines',bx,.364,.84,1.26,.497);
  for(const y of [.096,.713])box(bx,y,.48,1.446,.083,.786,wood);
  for(const a of [-.696,-.232,.232,.696])box(bx+a,.794,.48,.046,.301,.796,brass);
  for(let i=0;i<3;i++){
    const a=bx+.464*(i-1);
    box(a,.944,.419,.39,.347,.526,trim);
    for(let j=0;j<8;j++)box(a,.953+j*.004,.71-j*.079,.39,.346,.024,j%2?wood:brass).rotation.x=-.14;
    panel(a,.986,.74,.388,.388,jackets[i],0,-.14);
    box(a+.09,1.156,.129,.16,.067,.03,i===1?pink:gold);
  }
  box(bx,.726,.88,1.421,.145,.043,cherry);
  art('new',bx,.726,.908,.334,.134);
  for(const a of [-.54,.54])box(bx+a,.75,.908,.15,.024,.015,bulb);
  // Chalk sandwich board and a potted plant beside the left window.
  shadow(-6.274,0,.456,1.372,1.31);
  for(const s of [1,-1])box(-6.09,.46,.43+s*.127,.58,.934,.051,brass).rotation.x=-s*.283;
  art('sale',-6.09,.477,.59,.511,.787,0,-.283);
  mesh(fixed,new T.CylinderGeometry(.213,.139,.378,12),wood,-6.48,.192,.407);
  rod(-6.48,.374,.407,.231,.064,cherry);
  for(let i=0;i<23;i++){
    const t=i*2.4,r=.06+i*.008;
    const leaf=mesh(fixed,new T.OctahedronGeometry(1),i%2?'#267277':'#45a789',
      -6.48+r*Math.sin(t),.597+.112*Math.cos(i),.406+r*Math.cos(t));
    leaf.scale.set(.081,.291,.043);leaf.rotation.set(.19+r*3,t,0,'YXZ');
  }
  // Upstairs apartment and metal balcony.
  for(let i=0;i<4;i++){
    const a=x+(i-1.5)*1.112;
    box(a,5.145,.016,1.044,1.89,.089,ink);
    art('pane'+(i%2),a,5.145,.07,.966,1.79);
    box(a,5.145,.095,.042,1.854,.034,ink);
    box(a,5.54,.095,1,.039,.041,ink);
  }
  box(x,4.077,.31,4.91,.17,.721,ink);
  box(x,4.112,.68,4.91,.055,.034,metal);
  for(const y of [4.26,5.043])box(x,y,.627,4.85,.061,.065,ink);
  for(let i=0;i<=30;i++)box(x+(.16*i-2.4),4.64,.633,.027,.994,.036,ink);
  for(const s of [-1,1])box(x+2.4*s,5.043,.311,.05,.063,.61,ink);
  box(-6.087,4.509,.248,1.013,.681,.418,metal);
  art('fan',-6.087,4.509,.466,.978,.65);
  // Continue the building on the alley side: display alcove, service pipes, condenser.
  box(-1.83,3.17,-2,.084,1.04,3.98,ink);
  art('name',-1.779,3.17,-2,3.85,.777,turn);
  box(-1.814,1.515,-2.072,.099,1.693,2.893,ink);
  art('back',-1.753,1.515,-2.072,2.78,1.555,turn);
  for(let j=0;j<2;j++){
    const y=1.188+.645*j;
    for(let i=0;i<4;i++)art(i+4*j,-1.73,y,-1.082-.662*i,.538,.538,turn);
    box(-1.721,y-.291,-2.072,.114,.051,2.795,cherry);
  }
  for(const z of [-.429,-3.739]){
    rod(-1.762,3.244,z,.057,6.444,metal);
    for(const y of [.37,2.55,4.16,6.09])rod(-1.762,y,z,.069,.081,ink);
  }
  box(-1.762,4.324,-1.089,.326,.73,1.06,metal);
  art('fan',-1.593,4.324,-1.089,1.012,.687,turn);
  box(-1.83,5.26,-2.71,.1,1.361,1.432,ink);
  art('pane1',-1.77,5.26,-2.71,1.349,1.27,turn);
  for(let i=0;i<8;i++)box(-1.718,5.26,-2.12-i*.17,.037,1.318,.029,ink);
  return index=>{sleeve.material=jackets[index]??jackets[0];};
}
