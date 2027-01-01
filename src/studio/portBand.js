import * as T from 'three';
import { createKit } from './kit.js';
import { players,bit } from './portLayout.js';

const {PI,sin,cos}=Math;
const gold='#f4ac3c',brass='#ab5834',ivory='#fff0cd',navy='#202342',ink='#28162a';
const paint={guitar:'#ff91b6',drums:'#fbb33c',bass:'#58c9ec',mic:'#f76a4c'};
const orb=new T.SphereGeometry(1,16,12);

// Bake the torso, head and jointed paws separately so that only the joints
// need updating. All toy coordinates are relative to the soles of the boots.
function piece(parent,x=0,y=0,z=0){
  const k=createKit(),{mesh,fixed}=k;
  parent.add(fixed);
  function ell(x,y,z,w,h,d,color,angle=0){
    const part=mesh(fixed,orb,color,x,y,z);
    part.scale.set(w,h,d);part.rotation.z=angle;
    return part;
  }
  function finish(){
    parent.remove(fixed);
    k.bake(6);
    fixed.position.set(x,y,z);
    parent.add(fixed);
    return fixed;
  }
  return {...k,ell,finish};
}

function headOf(parent,id){
  const {ell,mesh,rod,box,cable,fixed,finish}=piece(parent,0,1.486,0);
  const bunny=id==='guitar',bear=id==='drums',fox=id==='mic',cat=id==='bass';
  const fur=paint[id];
  ell(0,0,0,.558,.486,.492,fur);
  for(const s of [-1,1]){
    if(bunny){
      ell(s*.232,.633,-.045,.162,.492,.115,fur,-s*.21);
      ell(s*.243,.667,.006,.095,.345,.081,'#eb527e',-s*.21);
    }else if(bear){
      ell(s*.404,.36,-.048,.218,.212,.133,fur);
      ell(s*.404,.36,.019,.132,.131,.086,brass);
    }else{
      for(const inset of [false,true]){
        const h=fox?.635:.508;
        const ear=mesh(fixed,new T.ConeGeometry(inset?.169:.253,inset?h*.68:h,4),
          inset?(fox?'#703442':'#e9829f'):fur,s*(inset?.352:.37),.4,inset?.154:-.011);
        ear.rotation.z=-s*.367;ear.scale.z=inset?.292:.782;
      }
    }
    if(fox)ell(s*.22,-.159,.313,.293,.156,.171,ivory,s*.407);
    ell(s*.218,.043,.443,.053,.082,.045,ink);
    ell(s*.211,.077,.479,.018,.024,.014,'#fffef7');
    ell(s*.333,-.071,.394,.079,.041,.027,'#f46a81');
    if(cat)for(const d of [-1,1])box(s*.485,-.077+.057*d,.355,.201,.016,.015,ink).rotation.z=d*s*.193;
    if(bear||cat){
      ell(s*.529,-.008,-.04,.113,.217,.197,navy);
      ell(s*.612,-.008,-.04,.06,.143,.135,gold);
    }
  }
  if(bear||cat)cable([[-.53,0,0],[-.464,.32,0],[0,.53,0],[.464,.32,0],[.53,0,0]],.036,navy);
  if(bear){
    rod(0,.533,.051,.27,.075,navy);
    rod(0,.664,.051,.192,.221,'#be3442');
    rod(0,.6,.051,.201,.048,gold);
  }
  if(bunny||fox){
    for(const s of [-1,1])ell(-.302+s*.093,.38,.255,.139,.097,.067,bunny?'#d62e51':'#fad04b',s*.45);
    ell(-.302,.374,.312,.064,.062,.04,ivory);
  }
  ell(0,-.117,.44,bear?.242:.164,bear?.16:.112,.082,ivory);
  ell(0,-.055,.526,.055,.037,.028,ink);
  if(fox)ell(0,-.17,.522,.058,.058,.023,ink);
  else cable([[-.08,-.149,.517],[-.043,-.176,.521],[0,-.154,.521],[.043,-.176,.521],[.08,-.149,.517]],.01,ink);
  return finish();
}

function strings(parent,bass){
  const {ell,box,rod,finish}=piece(parent,0,.637,.383);
  const color=bass?'#9f273c':'#191929';
  ell(-.238,-.022,0,.341,.276,.106,color);
  for(const side of [-1,1]){
    ell(.027,.112*side,0,.195,.13,.092,color);
    ell(.163,.181*side,0,.133,.049,.059,color,.178*side);
  }
  ell(-.026,0,.085,.191,.158,.035,ivory);
  box(.522,0,.085,1.058,.117,.102,'#6b3727');
  box(1.066,0,.085,.234,.167,.091,color).rotation.z=-.21;
  for(let i=0;i<10;i++)box(.108+i*.09,0,.14,.012,.114,.009,gold);
  for(let i=0;i<3;i++){
    rod(.995+.072*i,0,.093,.023,.245,ivory);
    box(.35,(i-1)*.034,.154,1.405,.009,.009,ivory);
  }
  for(const x of [-.337,-.158,.006])box(x,0,.126,.052,.179,.038,gold);
  for(const x of [-.354,-.244])ell(x,-.139,.097,.029,.029,.03,gold);
  const guitar=finish();
  guitar.scale.x=bass?-1:1;
  guitar.rotation.z=bass?-.512:.432;
  return guitar;
}

function kitOfDrums(parent){
  const {ell,rod,mesh,fixed,finish}=piece(parent);
  for(const s of [-1,1]){
    const x=s*.739;
    rod(x,.586,.34,.028,1.132,ivory);
    ell(x,1.066,.34,.302,.042,.302,gold,-s*.17);
    ell(x,1.092,.34,.074,.052,.079,brass);
    rod(.451*s,.57,.443,.256,.343,'#17818d');
    for(const y of [.393,.753])rod(.451*s,y,.443,.276,.047,ivory);
  }
  for(const [z,r,h,col] of [[.5,.45,.482,'#ca3b4e'],[.733,.451,.044,gold],[.768,.38,.051,ivory]]){
    rod(0,.45,z,r,h,col).rotation.x=PI/2;
  }
  mesh(fixed,new T.OctahedronGeometry(.236),navy,0,.45,.812).scale.set(.8,1,.16);
  finish();
}

function player(parent,{id,x,y,z,s}){
  const root=new T.Group();
  parent.add(root);root.position.set(x,y,z);root.scale.setScalar(s);
  root.rotation.y=-x*.095;
  const {ell,rod,box,finish}=piece(root);
  const fur=paint[id],drummer=id==='drums',fox=id==='mic';
  const suit=fox?'#c72c4c':drummer?'#0d778c':navy;
  ell(0,.699,0,.35,.467,.274,suit);
  for(const side of [-1,1]){
    rod(side*.161,.232,.014,.113,.326,navy);
    ell(side*.18,.106,.074,.173,.108,.207,ink);
    ell(side*.175,.166,.074,.153,.044,.167,brass);
    ell(side*.366,.858,0,.151,.147,.156,gold);
    ell(side*.082,.914,.266,.118,.079,.042,fox?gold:'#e43851',side*.249);
  }
  for(let i=0;i<3;i++)ell(0,.785-.106*i,.28,.03,.03,.023,ivory);
  if(fox){
    ell(.437,.59,-.19,.174,.491,.189,fur,-.612);
    ell(.677,.935,-.19,.139,.181,.149,ivory,-.612);
    rod(.244,.534,.585,.027,1.04,gold);
    rod(.244,.046,.585,.205,.076,navy);
    ell(.244,1.093,.585,.117,.152,.126,navy);
    for(let j=0;j<4;j++)box(.244,1.035+j*.045,.698,.146,.014,.015,ivory);
  }
  finish();
  if(drummer)kitOfDrums(root);
  else if(!fox)strings(root,id==='bass');
  const head=headOf(root,id);
  const arms=[-1,1].map(side=>{
    const {ell,rod,finish}=piece(root,side*.336,.891,.081);
    const strum=(id==='guitar'&&side<0)||(id==='bass'&&side>0);
    ell(0,-.125,.16,.13,.22,.137,suit).rotation.x=-.73;
    ell(0,-.23,.368,.119,.129,.137,fur);
    if(drummer)rod(0,.008,.44,.023,.572,ivory);
    const arm=finish();
    arm.rotation.z=drummer?side*1.6:fox?side*.51:side*(strum?-.42:1.96);
    return arm;
  });
  const base=arms.map(a=>a.rotation.z);
  return (beat,k,amount)=>{
    head.rotation.z=.076*sin(x+1)+k*.141*cos(beat+x);
    head.rotation.x=.07+amount*.14;
    head.position.y=1.486+amount*.081;
    for(const [i,a] of arms.entries()){
      const dir=i?1:-1;
      a.rotation.z=base[i]+(drummer?dir*.501*k*sin(2*beat+i*PI):fox&&i===0?-1.54*k:dir*.153*amount);
      a.rotation.x=drummer?dir*k*.277*sin(beat*2):amount*.391;
    }
  };
}

export function orchestra(scene){
  const stage=new T.Group();
  scene.add(stage);
  const band=players.map(p=>{
    const k=createKit(),{id,x,y,z}=p;
    const lamp=k.lit(paint[id]),dim=new T.Color(paint[id]),ivory=new T.Color('#fff6ad');
    const r=id==='drums'?1.104:.759;
    for(const [h,radius,height,c] of [[-.35,r,.634,navy],[-.151,r+.013,.181,lamp],[-.029,r+.044,.064,gold]]){
      k.rod(x,y+h,z,radius,height,c);
    }
    k.bake(7);stage.add(k.fixed);
    const play=player(stage,p);
    return (signal,u,mask)=>{
      const active=!!(mask&bit(id)),t=signal?.time??0;
      const level=active?Math.min(1,2.88*(signal?.[id]??0)):0;
      const wave=sin(PI*u);
      play(signal?4*PI*t:8*PI*u,level*.81+wave,Math.max(level,wave*Math.abs(sin(PI*8*u))));
      lamp.color.copy(dim).lerp(ivory,active?.407+.56*level:0).multiplyScalar(active?1.15:.42);
    };
  });
  return (signal,t,mask)=>{
    stage.visible=t>.16;
    if(!stage.visible)return;
    const u=T.MathUtils.smootherstep(t,.318,1);
    stage.position.y=-.368*(1-u);
    for(const play of band)play(signal,u,mask);
  };
}
