import * as T from 'three';
import { createKit } from './kit.js';
import { loft as surface } from './loft.js';
import { print } from './prints.js';
import { seeded } from './coastSky.js';

const tau=2*Math.PI;
const {cos,sin,abs,max}=Math;
const sides=[-1,1];

const loft=(sections,across)=>surface(sections,across,sections.length<8?12:36,3);

function model(){
  const {fixed:body,mesh,bake,cable}=createKit();
  const part=(geo,ink)=>mesh(body,geo,ink,0,0,0);
  function bulb(x,y,z,w,h,d,ink){
    const eye=mesh(body,new T.SphereGeometry(1,16,10),ink,x,y,z);
    eye.scale.set(w,h,d);
  }
  // Vertical and horizontal fins share the same rounded sections.
  const fin=(sections,ink,side=0)=>{
    const wing=part(loft(sections,side||1),ink);
    if(!side)wing.rotation.x=-tau/4;
  };
  function finish(){
    bake(100);
    // Weld the deformation across material boundaries, including the paint
    // and the eyes. Always sample the rest mesh so a print can be recreated.
    const buffers=body.children.map(child=>{
      const attr=child.geometry.attributes.position;
      attr.setUsage(T.DynamicDrawUsage);
      child.geometry.computeBoundingSphere();
      child.geometry.boundingSphere.radius+=2;
      return {attr,rest:attr.array.slice()};
    });
    return {body,bend(fn){
      for(const {attr,rest} of buffers){
        for(let i=0;i<rest.length;i+=3)fn(attr.array,i,rest[i],rest[i+1],rest[i+2]);
        attr.needsUpdate=true;
      }
    }};
  }
  return {part,fin,bulb,cable,finish};
}

function spots(c,w,h){
  const rand=seeded(188);
  c.fillStyle='#1b4469';c.fillRect(0,0,w,h);
  const g=c.createLinearGradient(0,0,0,h);
  for(const [k,v] of [[0,'#ffefd4'],[.18,'#ede6d9'],[.21,'#8db7c2'],[.22,'#16345a'],[.32,'#21466c'],[.5,'#276079'],[.68,'#21466c'],[.78,'#16345a'],[.79,'#8db7c2'],[.82,'#ede6d9'],[1,'#ffefd4']])g.addColorStop(k,v);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let j=0;j<7;j++){
    c.fillStyle='#91deda55';c.fillRect(0,h*(.238+j*.087),w,3);
  }
  for(let i=0;i<16;i++){
    const left=i*w/16;
    c.fillStyle='#99eae660';c.fillRect(left,.22*h,4,h*.56);
    for(let j=0;j<14;j++)for(let q=0;q<2;q++){
      const x=left+(q+.52+rand()*.4-.2)*w/32,y=h*(.24+.039*(j+rand()*.6));
      const r=(5+rand()*4)*(i<4?1.55:1);
      c.beginPath();c.ellipse(x,y,r,r*.91,0,0,tau);c.fillStyle='#fffbd8';c.fill();
    }
  }
}

function shark(){
  const {part,fin,bulb,cable,finish}=model();
  const navy='#1b4766',pearl='#ffedd5',ink='#09142c';
  part(loft([[-3.74,.01,.03,.03],[-3.5,0,.19,.17],[-2.85,0,.27,.31],[-2.36,.02,.38,.43],
    [-1.65,.04,.54,.61],[-.94,.02,.71,.82],[-.24,0,.8,.98],[.61,0,.89,1.11],
    [1.29,0,.89,1.17],[1.98,-.01,.84,1.21],[2.65,-.02,.74,1.23],[3.18,-.06,.61,1.17],
    [3.63,-.09,.49,1.08],[4.01,-.13,.35,.91],[4.25,-.14,.18,.66],[4.33,-.14,.01,.01]]),
    new T.MeshLambertMaterial({map:print(1536,768,spots)}));
  fin([[-1.28,-4.48,.005,.003],[-.87,-4.02,.059,.18],[-.42,-3.66,.087,.214],[0,-3.55,.148,.33],
    [.52,-3.72,.104,.344],[1.33,-4.16,.059,.2],[2.04,-4.91,.003,.006]],navy);
  fin([[.42,-.6,.17,.85],[.86,-.61,.141,.541],[1.44,-.91,.067,.272],[1.7,-1.25,.006,.003]],navy);
  fin([[.21,-2.48,.08,.46],[.54,-2.5,.05,.16],[.75,-2.73,.005,.01]],navy);
  for(const side of sides){
    fin([[.64,1.04,.17,.93,-.26],[1.31,.92,.146,.76,-.44],[1.85,.6,.114,.55,-.54],
      [2.4,.08,.056,.31,-.58],[2.83,-.61,.003,.002,-.45]],navy,side);
    fin([[.38,-1.48,.141,.41,-.17],[.86,-1.71,.066,.24,-.31],[1.26,-2.16,.003,.005,-.35]],navy,side);
    for(let k=0;k<5;k++){
      const x=1.68+k*.169,z=(1.201+k*.007)*side;
      cable([[x-.04,.28,z*.93],[x,.03,z],[x+.031,-.16,z*.99],[x,-.35,z*.893]],.025,ink);
    }
    bulb(3.41,.01,1.098*side,.136,.125,.094,'#a9b7ae');
    bulb(3.43,.013,1.122*side,.099,.094,.092,ink);
    bulb(3.461,.058,1.198*side,.033,.028,.027,'#ffffff');
    cable([[4.16,-.063,.62*side],[4.07,-.074,.74*side]],.026,ink);
  }
  const mouth=Array.from({length:29},(_,i)=>{
    const t=(i-14)/14;
    return [4.342-.52*t**4-.178*t*t,-.203+.047*t*t,1.055*t];
  });
  cable(mouth.map(([x,y,z])=>[x-.043,y-.078,z]),.08,pearl);
  cable(mouth,.054,ink);
  return finish();
}

function ray(){
  const {part,fin,bulb,cable,finish}=model();
  const ink='#112045',smoke='#274873',belly='#fff3e0';
  part(loft([[-1.68,0,.047,.068],[-1.29,0,.097,.24],[-.86,-.02,.192,.57],[-.21,-.02,.28,.83],
    [.48,0,.317,.94],[.94,.04,.294,.94],[1.34,.085,.207,.81],[1.44,.072,.018,.05]]),belly);
  for(const side of sides){
    const wings=[[.25,.07,.26,1.28],[.83,.126,.21,1.14],[1.36,.15,.142,.844],[2.12,.031,.08,.51],[2.9,-.2,.04,.21],[3.5,-.62,.007,.002]];
    fin(wings,ink,side);
    fin(wings.map(([z,x,h,w])=>[z*.873,x+.025,h*.91,w*.81,-.064]),belly,side);
    bulb(.83,.046,side*.877,.397,.198,.21,ink);
    bulb(1.01,.006,side*1.012,.083,.107,.105,smoke);
    fin([[.362,1.41,.003,.007,-.152],[.513,1.612,.076,.521,-.083],[.715,1.389,.113,.446,.009],
      [.861,1.03,.113,.19,.028]],smoke,side);
    for(let j=0;j<5;j++){
      const x=.854-j*.147;
      cable([[x-.142,-.355,.128*side],[x-.024,-.334,.35*side],[x,-.274,.63*side]],.023,ink);
    }
    for(let i=0;i<7;i++)bulb(.051-.113*i,-.305+.026*i,(.28+.093*cos(5*i))*side,.062,.032,.035,smoke);
  }
  cable([[-1.25,0,0],[-2,-.01,0],[-2.65,-.07,.29],[-3.43,.031,.15]],.026,ink);
  bulb(1.36,.031,0,.112,.089,.481,ink);
  return finish();
}

function stripes(c,w,h){
  c.fillStyle='#ff6108';c.fillRect(0,0,w,h);
  for(const pos of [.165,.436,.72])for(const border of [true,false]){
    c.fillStyle=border?'#201626':'#fffedf';
    c.beginPath();
    for(let i=0;i<=240;i++){
      const v=i/240;
      const x=pos+.037*cos(v*tau)+(pos===.436?.031*cos(v*tau*4):0);
      const band=pos===.165?.053:.11;
      c.fillRect((x-(border?.011:0))*w,i*h/240,(band+(border?.022:0))*w,h/240+1);
    }
  }
}

function clownfish(){
  const {part,fin,bulb,cable,finish}=model();
  const dark='#210f23',orange='#ff690b';
  part(loft([[-.53,0,.001,.001],[-.462,0,.073,.054],[-.273,0,.147,.104],[-.041,0,.237,.122],
    [.178,.006,.218,.123],[.311,.02,.143,.102],[.407,.013,.064,.056],[.449,.009,.001,.001]]),
    new T.MeshLambertMaterial({map:print(512,256,stripes)}));
  for(const k of [1,.875]){
    const paint=k===1?dark:orange;
    fin([[0,-.599,.044,.204*k],[.11*k,-.661,.033,.126*k],[.185*k,-.691,.002,.002]].map(([y,x,h,w])=>[y,x+(1-k)*.28,h/k,w]),paint);
    fin([[-.185*k,-.69,.001,.001],[-.1*k,-.65,.031,.132*k],[.01,-.599,.042,.195*k]].map(([y,x,h,w])=>[y,x+(1-k)*.28,h/k,w]),paint);
    fin([[.09,-.107,.034,.312],[.237*k,-.051,.022/k,.23],[.329*k,-.129,.001,.001]],paint);
    fin([[-.31*k,-.184,.001,.002],[-.228*k,-.13,.024/k,.12],[-.106,-.101,.027,.137]],paint);
    for(const side of sides)fin([[.076,.081,.042,.055,-.021],[.153,-.004,.081,.097,-.061],
      [.267*k,-.13*k,.018,.003,-.104]],paint,side);
  }
  for(const side of sides){
    bulb(.294,.054,side*.099,.065,.066,.031,'#ffca64');
    bulb(.302,.054,side*.105,.048,.049,.035,dark);
    bulb(.32,.074,side*.135,.014,.014,.011,'#ffffff');
    cable([[.384,-.007,.079*side],[.409,-.023,.056*side],[.433,-.018,0]],.008,dark);
  }
  return finish();
}

export function fish(scene){
  const whale=shark(),manta=ray(),pair=[clownfish(),clownfish()];
  scene.add(whale.body,manta.body,...pair.map(f=>f.body));
  return {
    shark:whale.body,ray:manta.body,clown:pair[0].body,
    swim(t){
      whale.body.position.set(-.01+.63*sin(t),2.69+.29*sin(t*2),-14.7-.67*sin(t));
      whale.body.rotation.set(.38+.11*cos(t),-.53-.22*sin(t),.039*cos(t*2),'YXZ');
      whale.bend((p,i,x,y,z)=>{
        p[i+2]=z+.033*max(0,1.77-x)**2*sin(t*4+x*.81);
        p[i+1]=y+.14*max(0,abs(z)-1.05)*cos(t*2);
      });
      manta.body.position.set(.31*sin(t),9.63+.23*cos(2*t),-3.63-.33*sin(t));
      manta.body.rotation.set(-.106,tau/4+.22*cos(t),-.07*cos(t),'YXZ');
      manta.bend((p,i,x,y,z)=>{
        const k=max(0,abs(z)-.65);
        p[i+1]=y+.201*k*k*sin(t*3-.56*k);
        p[i+2]=z+.063*max(0,-x-1.44)**2*sin(t*3+1.5*x);
      });
      pair.forEach(({body,bend},j)=>{
        const phase=t*2+j*.75;
        body.position.set(-4.93-j*.37-.13*sin(phase),1.62-.41*j+.134*sin(phase),4.13-.75*j-.31*sin(phase));
        body.rotation.set(.03*sin(t),tau/4+j*Math.PI-.28*cos(phase),.14*cos(phase),'YXZ');
        body.scale.setScalar(j?.79:1.26);
        bend((p,i,x,y,z)=>{p[i+2]=z+.21*max(0,-x+.17)**2*sin(t*17+x*5);});
      });
    }
  };
}
