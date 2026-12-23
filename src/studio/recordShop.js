import * as T from 'three';
import { print } from './prints.js';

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
  return (id,x,y,z,w,h,ry=0,rx=0)=>{
    const obj=panel(x,y,z,w,h,mat,ry,rx);
    if(id==='vinyl')obj.geometry=new T.CircleGeometry(w/2,48);
    const [u,v,a,b]=cuts[id],uv=obj.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)
      uv.setXY(i,(u+2+uv.getX(i)*(a-4))/2048,1-(v+b-2-uv.getY(i)*(b-4))/1024);
    return obj;
  };
}

export function buildRecordShop(kit){
  const {fixed,box,panel,mesh,rod,lit,glow,shadow,turn,up}=kit;
  const art=shopPrints(kit), x=-4.35;
  const ink='#191629',blue='#393966',metal='#746780',trim='#58475b';
  const wood='#974848',cherry='#66273a',brass='#db8555';
  const bulb=lit('#fff3be'),pink=lit('#ff6987'),gold=lit('#ffbe72');
  const halo=glow('#ff993b',.4),rose=glow('#ff2663',.42);

  // A little light box behind the storefront, with real shelf depth.
  box(x,4.55,-2,5,3.94,4,blue);
  box(x,6.54,-2,5.1,.12,4.16,ink);
  box(x,.065,-2,4.98,.13,4,wood);
  box(x,1.35,-3.92,4.99,2.45,.15,ink);
  art('back',x,1.355,-3.83,4.8,2.45);
  for(const s of [-1,1]){
    box(x+2.41*s,1.3,-2,.18,2.6,4,cherry);
    art('back',x+2.305*s,1.35,-1.96,3.82,2.44,-s*turn);
    for(const y of [.7,1.26,1.82]){
      box(x+2.14*s,y,-2,.32,.07,3.53,wood);
      for(let i=0;i<7;i++)art((i+Math.round(y*8))%8,x+2.05*s,y+.245,-3.49+i*.49,.42,.42,-s*turn);
    }
  }
  for(const [j,y] of [.49,1.04,1.61].entries()){
    box(x,y,-3.66,4.61,.084,.36,wood);
    box(x,y-.04,-3.5,4.55,.025,.038,gold);
    for(let i=0;i<9;i++)art((i+3*j)%8,x+(i-4)*.489,y+.258,-3.57,.43,.43,0,-.14);
  }
  for(const z of [-3.1,-1.31,-.4]){
    box(x,2.53,z,4.45,.11,.18,ink);
    box(x,2.47,z,4.29,.048,.14,bulb);
    panel(x,2.41,z+.11,5.3,.75,halo);
  }
  for(const a of [x-2.36,x-.3,x+.58,x+2.36])box(a,1.32,-.006,.105,2.64,.124,ink);
  // A high counter on the left, with the cash register and turntable.
  box(-5.49,.555,-1,1.83,.86,.69,cherry);
  box(-5.49,1.01,-1,1.91,.085,.75,brass);
  art('spines',-5.49,.72,-.633,1.77,.44);
  box(-5.95,1.104,-1,.49,.102,.38,ink);
  box(-5.95,1.23,-1.03,.37,.21,.16,trim).rotation.x=-.15;
  box(-5.95,1.25,-.934,.3,.088,.031,bulb);
  box(-5.04,1.1,-1,.56,.09,.41,trim);
  rod(-5.07,1.156,-1,.184,.028,ink);
  rod(-5.07,1.176,-1,.047,.022,pink);
  box(-4.85,1.19,-.96,.02,.02,.24,bulb,-.35);
  for(const a of [-4.55,-3.91])rod(a,2.34,-.059,.009,.48,ink);
  box(-4.23,2.057,-.06,.747,.315,.065,ink);
  art('open',-4.23,2.057,-.02,.71,.28);
  box(-3.05,.55,-.8,1.48,.86,.54,wood);
  for(let j=0;j<2;j++){
    const y=.63+j*.49;
    box(-3.05,y,-.47,1.54,.07,.24,cherry);
    for(let i=0;i<3;i++)art((i+3*j+6)%8,-3.53+.48*i,y+.245,-.436,.43,.43,0,-.12);
  }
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
    art(i,a,.986,.74,.388,.388,0,-.14);
    box(a+.09,1.156,.129,.16,.067,.03,i===1?pink:gold);
  }
  box(bx,.726,.88,1.421,.145,.043,cherry);
  art('new',bx,.726,.908,.334,.134);
  for(const a of [-.54,.54])box(bx+a,.75,.908,.15,.024,.015,bulb);
  // Chalk sandwich board and a potted plant beside the left window.
  shadow(-5.8,0,.456,1.95,1.34);
  for(const s of [1,-1])box(-5.578,.46,.43+s*.127,.58,.934,.051,brass).rotation.x=-s*.283;
  art('sale',-5.578,.477,.59,.511,.787,0,-.283);
  mesh(fixed,new T.CylinderGeometry(.213,.139,.378,12),wood,-6.112,.192,.407);
  rod(-6.112,.374,.407,.231,.064,cherry);
  for(let i=0;i<23;i++){
    const t=i*2.4,r=.06+i*.008;
    const leaf=mesh(fixed,new T.OctahedronGeometry(1),i%2?'#267277':'#45a789',
      -6.112+r*Math.sin(t),.597+.112*Math.cos(i),.406+r*Math.cos(t));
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
}
