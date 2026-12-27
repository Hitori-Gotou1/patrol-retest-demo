import * as T from 'three';
import { pitchColors } from './tapes.js';
import { print } from './prints.js';

// Eight beats of the guitar take, matching the pitch order on the editor.
function drawSession(c, w, h, notes) {
  const rect=(x,y,width,height,color)=>{
    c.fillStyle=color;
    c.fillRect(x,y,width,height);
  };
  const label=(s,x,y,font,color)=>{
    c.fillStyle=color;
    c.font=font;
    c.fillText(s,x,y);
  };
  const ink='#1d1d34', paper='#fff6ed', pink='#ff9abc';
  rect(0,0,w,h,ink);
  rect(0,0,w,118,'#363250');
  // The miniature offset-waist guitar on the left of the session name.
  c.save();
  c.translate(42,82);
  c.rotate(.77);
  rect(-5,-89,10,89,paper);
  rect(-8,-94,18,20,pink);
  c.beginPath();
  c.moveTo(-27,-36);
  c.bezierCurveTo(-4,-11,10,-19,18,-27);
  c.bezierCurveTo(10,-8,35,3,17,19);
  c.bezierCurveTo(-2,39,-48,25,-28,1);
  c.quadraticCurveTo(-14,-9,-27,-36);
  c.fillStyle=pink;
  c.fill();
  rect(-11,3,21,6,ink);
  c.restore();
  label('guitarhero',122,83,'italic 900 78px sans-serif',paper);
  rect(578,28,62,62,ink);
  rect(596,46,26,26,paper);
  c.beginPath();
  c.moveTo(681,34);c.lineTo(724,59);c.lineTo(681,84);
  c.fillStyle='#8fe9db';c.fill();
  c.beginPath();c.arc(790,59,22,0,2*Math.PI);c.fillStyle='#ff7487';c.fill();
  label('120 BPM',873,77,'bold 48px monospace',pink);
  label('4/4',1136,77,'bold 48px monospace',paper);
  const pitch=['','G','A','B','D','E'];
  c.textAlign='center';
  for(let n=1;n<=5;n++){
    const y=186+(5-n)*84;
    rect(8,y,103,76,n%2?'#fff0dc':'#d5c4d4');
    label(pitch[n],59,y+57,'bold 58px monospace',ink);
  }
  for(let i=0;i<8;i++){
    const x=122+i*134, downbeat=i%4===0;
    label(i+1,x+63,166,'bold 43px monospace',downbeat?'#ffdf88':paper);
    if(downbeat)rect(x-7,130,4,566,'#fff5b7');
    for(let n=1;n<=5;n++){
      const y=186+(5-n)*84;
      const on=notes[i]===n;
      rect(x,y,126,76,on?pitchColors[n]:i%2?'#342e4e':'#443959');
      if(on){
        rect(x,y,126,6,'#ffe6ca');
        label(pitch[n],x+63,y+59,'900 58px monospace',ink);
      }
    }
    // A silent beat leaves its section of the waveform flat too.
    rect(x,619,126,74,'#1d384a');
    rect(x,655,126,3,'#82e6d4');
    if(notes[i])for(let j=0;j<24;j++){
      const amp=(24+10*Math.cos(j*notes[i]))*Math.exp(-j/10);
      rect(x+4+j*5,656-amp,4,2*amp,'#82e6d4');
    }
  }
  for(let j=0;j<2;j++) for(let i=0;i<31;i++) {
    rect(1214+j*27,677-i*16,18,12,i>24-3*j?'#413953':i>18?'#ffd57b':'#89edd0');
  }
  label('GTR',59,674,'bold 47px monospace','#82e6d4');
}

function drawOak(c,w,h) {
  c.fillStyle='#efc593';
  c.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){
    c.fillStyle=i%3?'#ffeac636':'#96544920';
    c.fillRect((i*2659)%(w+270)-270,(i*827)%h,100+(i*7)%300,1+i%3);
  }
  // Baked contact shading under the items that never move.
  for(const [x,z,r,d] of [[0,-.215,.27,.18],[0,.185,.39,.16],[-.69,-.215,.27,.19],
    [-.487,-.044,.125,.14],[.653,-.209,.22,.16],[.51,.16,.191,.12],[-.589,.216,.25,.2],[.30,.215,.09,.117]]) {
    c.save();
    c.translate((x/1.87+.5)*w,(z/.78+.5)*h);
    c.scale(r*w/1.87,d*h/.78);
    const shade=c.createRadialGradient(0,0,.1,0,0,1);
    shade.addColorStop(0,'#60213f9c');
    shade.addColorStop(1,'#60213f00');
    c.fillStyle=shade;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
}

function drawNotes(c,w,h,notes){
  c.fillStyle='#fff5da';c.fillRect(0,0,w,h);
  c.fillStyle='#f9b49f';c.fillRect(26,37,252,23);
  c.fillStyle='#593249';c.font='italic 900 41px sans-serif';
  c.fillText('RIFF   /   TAB',27,56);
  // Standard tuning, frets 10–12. G4 A4 B4 D5 E5 on the top three strings.
  const frets=[null,[2,12],[1,10],[1,12],[0,10],[0,12]];
  for(let j=0;j<6;j++)c.fillRect(24,105+j*33,w-48,2);
  for(let j=0;j<3;j++)c.fillRect(24+j*(w-48)/2,105,2,166);
  c.font='bold 30px monospace';
  c.textAlign='center';
  notes.forEach((n,i)=>{
    if(!n)return;
    const [string,fret]=frets[n];
    const x=49+i*50,y=105+string*33;
    c.fillStyle='#fff5da';c.fillRect(x-20,y-15,40,31);
    c.fillStyle='#593249';c.fillText(fret,x,y+11);
  });
}

export function buildRecordDesk(score) {
  const group=new T.Group();
  const material=color=>new T.MeshLambertMaterial({color});
  const ink=material('#292235'), slate=material('#55495f'), nickel=material('#cbc2d2');
  const cream=material('#fff3dc'), oak=material('#ebb77b'), walnut=material('#955942');
  const pink=material('#fa87aa'), berry=material('#b23a65'), sky=material('#8fc1de');
  const gold=material('#ffce64'), mint=new T.MeshBasicMaterial({color:'#79ffe2'});
  const screen=new T.MeshBasicMaterial({map:score(1280,720,drawSession)});
  const grain=new T.MeshLambertMaterial({map:print(1024,428,drawOak)});
  const sheet=new T.MeshLambertMaterial({map:score(448,324,drawNotes)});
  function add(parent,g,m,x,y,z){
    const part=new T.Mesh(g,m);
    parent.add(part);part.position.set(x,y,z);
    return part;
  }
  function box(m,x,y,z,w,h,d,parent=group){
    return add(parent,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function disk(m,x,y,z,r,d,side=false,parent=group){
    const part=add(parent,new T.CylinderGeometry(r,r,d,18),m,x,y,z);
    if(side)part.rotation.x=Math.PI/2;
    return part;
  }
  function cord(m,r,points){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    return add(group,new T.TubeGeometry(path,points.length*3,r,6),m,0,0,0);
  }
  // Oak worktop and a cream three-drawer pedestal.
  box(oak,0,.714,0,1.87,.052,.768);
  add(group,new T.PlaneGeometry(1.87,.768),grain,0,.741,0).rotation.x=-Math.PI/2;
  box(walnut,0,.699,.384,1.87,.007,.002);
  box(oak,0,.544,-.32,1.74,.28,.04);
  box(walnut,-.67,.35,-.006,.454,.68,.677);
  for (const side of [-1,1]) {
    box(cream,-.67+.227*side,.35,-.014,.033,.7,.682);
    box(cream,.853,.345,.29*side,.065,.69,.065);
    box(walnut,.853,.026,.29*side,.068,.052,.068);
  }
  for(let i=0;i<3;i++){
    const y=.14+i*.219;
    box(cream,-.67,y,.337,.421,.209,.036);
    box(oak,-.67,y+.027,.373,.16,.027,.03);
    for(const sign of [-1,1])disk(walnut,-.67+sign*.059,y+.027,.387,.006,.004,true);
  }
  // Washi tape and overlapping square stickers.
  box(pink,-.80,.598,.358,.067,.07,.004).rotation.z=.11;
  box(gold,-.76,.562,.362,.052,.051,.004).rotation.z=-.13;
  box(sky,-.776,.633,.361,.049,.017,.003).rotation.z=-.21;
  box(pink,.45,.714,.386,.145,.036,.002);
  for(let i=0;i<5;i++)box(cream,.40+.025*i,.714,.388,.008,.033,.002).rotation.z=-.42;
  box(oak,.712,.098,-.012,.354,.04,.655);
  // A small desktop tower under the right end.
  box(slate,.699,.349,-.028,.232,.462,.502);
  box(cream,.699,.349,.221,.235,.466,.034);
  for(let i=0;i<9;i++)box(slate,.699,.197+.019*i,.239,.165,.007,.002);
  box(nickel,.699,.489,.239,.192,.056,.004);
  box(ink,.699,.492,.242,.146,.006,.003);
  disk(pink,.76,.409,.241,.022,.009,true);
  disk(mint,.693,.409,.241,.007,.008,true);

  // Display, stand, signal cable and a sticky-note bookmark.
  box(slate,0,.758,-.217,.334,.033,.167);
  box(ink,0,.925,-.242,.074,.33,.063);
  for (const x of [-.315,.372]) {
    disk(slate,x,.743,-.319,.035,.005);
    disk(ink,x,.747,-.319,.025,.004);
  }
  cord(ink,.005,[[.079,.974,-.22],[.11,.847,-.255],[.273,.754,-.311],[.371,.754,-.321],[.373,.716,-.321]]);
  box(ink,0,1.10,-.197,.744,.438,.066);
  box(slate,0,.892,-.162,.742,.026,.005);
  disk(mint,.338,.892,-.158,.004,.003,true);
  add(group,new T.PlaneGeometry(.712,.4),screen,0,1.102,-.163);
  box(gold,-.302,.863,-.154,.076,.066,.005).rotation.z=.09;
  box(pink,-.301,.897,-.15,.042,.014,.005).rotation.z=-.07;
  for(let i=0;i<3;i++)box(berry,-.307,.876-i*.012,-.15,.041-i*.006,.003,.003).rotation.z=.09;

  // Compact keyboard with coloured escape, enter and space keys.
  box(berry,-.036,.755,.179,.452,.028,.167);
  box(pink,-.036,.768,.179,.448,.014,.163);
  for(let row=0;row<5;row++)for(let col=0;col<14;col++){
    if(row===4 && col>=4 && col<=9)continue;
    const color=(!row&&!col)?gold:col===13||(!col&&row>1)?sky:cream;
    box(color,-.231+.03*col,.785,.119+.03*row,.027,.021,.027);
  }
  box(cream,-.036,.785,.239,.177,.021,.027);
  cord(cream,.004,[[-.187,.761,.1],[-.203,.751,.031],[-.2,.754,-.091],[-.257,.754,-.281],[-.312,.752,-.317],[-.312,.717,-.317]]);
  box(slate,.294,.746,.199,.14,.008,.208);
  const mouse=add(group,new T.SphereGeometry(.04,16,10),cream,.296,.759,.202);
  mouse.scale.set(.84,.59,1.43);
  box(pink,.296,.782,.18,.008,.007,.023);

  // Right hand headphone stand and rose-coloured audio interface.
  disk(walnut,.652,.754,-.206,.106,.024);
  disk(nickel,.652,.949,-.224,.012,.391);
  box(ink,.652,1.13,-.19,.11,.027,.135);
  const arch=[[.527,.962,-.157],[.532,1.076,-.157],[.586,1.147,-.157],
    [.652,1.162,-.157],[.718,1.147,-.157],[.772,1.076,-.157],[.777,.962,-.157]];
  cord(ink,.019,arch);
  cord(pink,.008,arch.map(([x,y,z])=>[x,y,z+.015]));
  for(const s of [-1,1]){
    for(const [m,off,r,d] of [[ink,.099,.081,.045],[pink,.133,.074,.036],[berry,.153,.052,.008]]){
      const pad=disk(m,.652+s*off,.938,-.157,r,d);
      pad.rotation.z=Math.PI/2;
    }
  }
  box(berry,.509,.787,.122,.233,.092,.163);
  box(ink,.509,.789,.204,.221,.072,.008);
  for(let i=0;i<2;i++){
    disk(nickel,.427+.043*i,.789,.209,.017,.009,true);
    disk(ink,.427+.043*i,.789,.214,.011,.007,true);
  }
  disk(nickel,.56,.789,.216,.026,.021,true);
  disk(cream,.56,.789,.229,.024,.006,true);
  for(let i=0;i<4;i++)box(i===3?gold:mint,.505,.773+.011*i,.21,.009,.006,.004);
  disk(slate,.604,.782,.215,.01,.019,true);
  cord(ink,.004,[[.604,.782,.221],[.614,.766,.266],[.653,.749,.269],
    [.656,.75,.009],[.603,.744,-.06],[.543,.856,-.156]]);

  // Reference books at the back, manuscript and pencil in arm's reach.
  const spines=[sky,pink,cream,berry,gold];
  for(let i=0;i<5;i++){
    const x=-.867+i*.053, h=[.342,.288,.307,.319,.268][i];
    box(spines[i],x,.741+h/2,-.225,.05,h,.22);
    for(const y of [.764,.741+h-.027])box(i===2?pink:cream,x,y,-.114,.049,.012,.004);
    box(i===2?berry:cream,x,.741+h-.092,-.114,.015,.069,.004);
  }
  const pad=new T.Group();
  group.add(pad);pad.position.set(-.596,.741,.216);pad.rotation.y=.131;
  box(sky,0,.008,0,.363,.016,.264,pad);
  box(cream,.005,.019,0,.342,.012,.253,pad);
  add(pad,new T.PlaneGeometry(.339,.246),sheet,.005,.026,0).rotation.x=-Math.PI/2;
  for(let i=0;i<9;i++)box(slate,-.169,.026,-.106+i*.026,.029,.007,.007,pad);
  box(gold,.067,.033,.087,.193,.014,.014,pad).rotation.y=-.18;
  box(pink,.172,.033,.106,.02,.014,.015,pad).rotation.y=-.18;

  // A USB condenser mic on a short stem, aimed slightly up at the player.
  disk(ink,-.486,.756,-.045,.098,.03);
  disk(nickel,-.486,.829,-.045,.011,.132);
  const mic=new T.Group();
  group.add(mic);mic.position.set(-.486,.946,-.045);mic.rotation.x=-.26;
  disk(slate,0,0,0,.047,.17,false,mic);
  disk(nickel,0,.107,0,.045,.078,false,mic);
  add(mic,new T.SphereGeometry(.045,14,6),nickel,0,.146,0).scale.y=.58;
  for(let i=0;i<4;i++)disk(slate,0,.088+i*.016,0,.046,.004,false,mic);
  disk(pink,0,.065,0,.049,.013,false,mic);
  disk(ink,0,-.012,.046,.018,.009,true,mic);
  disk(mint,0,.024,.047,.005,.005,true,mic);
  cord(ink,.005,[[-.494,.873,-.03],[-.526,.818,.015],[-.388,.753,.012],[-.394,.753,-.247],[-.325,.751,-.319],[-.325,.719,-.319]]);
  return {group,screen};
}

// Keep the desk lamp legible against the bay. Paper ribs and a small brass
// pull should still be visible when the window has a direct line to the sun.
export function buildDeskLamp(kit){
  const {rod,mesh,fixed,lit,panel,glow}=kit;
  const brass='#a4603a',gold='#e5a356',base='#315c64';
  const x=.51,z=-2.06;
  for(const [y,r,h,ink] of [
    [.754,.108,.022,base],[.769,.103,.008,gold],[.78,.092,.013,base],
    [.799,.037,.032,brass],[.974,.012,.336,base],[1.121,.033,.057,brass],
    [1.322,.034,.028,gold],[1.341,.014,.013,base]
  ])rod(x,y,z,r,h,ink);
  const lamp=new T.MeshBasicMaterial({side:T.DoubleSide,map:print(512,256,(c,w,h)=>{
    const cloth=c.createLinearGradient(0,0,0,h);
    ['#ec9262','#ffd695','#fff9c8','#fff0af','#f5b065'].forEach((tone,i)=>cloth.addColorStop(i/4,tone));
    c.fillStyle=cloth;c.fillRect(0,0,w,h);
    const pleat=c.createLinearGradient(0,0,16,0);
    pleat.addColorStop(0,'#ab423f58');pleat.addColorStop(.55,'#fffecc4c');pleat.addColorStop(1,'#ae563434');
    for(let i=0;i<32;i++){c.fillStyle=pleat;c.fillRect(0,0,16,h);c.translate(16,0);}
  })});
  mesh(fixed,new T.CylinderGeometry(.087,.158,.189,64,1,true),lamp,x,1.22,z);
  rod(x,1.128,z,.154,.006,lit('#fff8be'));
  for(const [y,r] of [[1.126,.157],[1.314,.087]]){
    mesh(fixed,new T.TorusGeometry(r,.004,6,48),brass,x,y,z).rotation.x=kit.turn;
  }
  rod(x+.092,1.047,z,.002,.163,brass);
  for(let j=0;j<9;j++)rod(x+.092,1.12-j*.018,z,.004,.007,gold);
  mesh(fixed,new T.SphereGeometry(.013,12,10),base,x+.092,.967,z);
  const aura=glow('#ffb361',.25);
  panel(x,1.13,-1.889,.85,.73,aura);
  return {lamp,aura};
}
