import * as T from 'three';
import { print } from './prints.js';
import { horizon } from './horizon.js';
import { fireworks } from './fireworks.js';

function ribbon(c,w,h){
  const gradient=c.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'#fff8dc');
  gradient.addColorStop(.55,'#ffedca');
  gradient.addColorStop(1,'#5ed8d7');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  c.strokeStyle='#9d5062';c.lineWidth=3;
  c.strokeRect(9,10,w-18,h-20);
  c.fillStyle='#255274';c.textAlign='center';c.font='bold 122px serif';
  c.fillText('海',w/2,207);c.fillText('風',w/2,364);
  c.fillStyle='#d8424b';c.beginPath();c.arc(153,406,17,0,Math.PI*2);c.fill();
  for(let y=0;y<7;y++)for(let x=0;x<6;x++){
    const u=x*60+(y%2)*30-32,v=h-140+y*26;
    c.fillStyle=y%2?'#24678e':'#46b1bf';
    c.beginPath();c.arc(u,v,30,Math.PI,2*Math.PI);c.fill();
    c.strokeStyle='#fff8d9';c.lineWidth=2;
    for(let j=1;j<5;j++){
      c.beginPath();c.arc(u,v,7*j,Math.PI,2*Math.PI);c.stroke();
    }
  }
}

function enamel(c,w,h){
  c.scale(w/600,h/540);
  function fish(x,y,a,s,body){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);
    c.fillStyle=body;
    c.fill(new Path2D('M105 0C164 -2 156 -53 246 -67Q186 -21 210 -4L259 36Q174 64 114 23Q164 66 143 97Q72 67 63 20Z'));
    c.beginPath();c.ellipse(40,4,80,57,0,0,2*Math.PI);c.fill();
    c.fillStyle='#ffb347';c.beginPath();c.ellipse(61,-14,31,19,-.45,0,2*Math.PI);c.fill();
    c.fillStyle='#fff7d9';c.beginPath();c.arc(-13,-10,15,0,2*Math.PI);c.fill();
    c.fillStyle='#452638';c.beginPath();c.arc(-16,-10,9,0,2*Math.PI);c.fill();
    c.restore();
  }
  fish(155,261,.36,1.22,'#ff414e');
  fish(419,429,3.4,.80,'#ffc335');
  for(const [x,y,r] of [[94,162,17],[154,109,24],[469,376,11],[506,331,20]]){
    c.strokeStyle='#fffee6';c.lineWidth=6;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.stroke();
  }
}

// A cut rim, a suspended ceramic clapper and a separate flexible paper sail.
// All are in front of the sash, so the sightline changes when walking past.
function windBell(kit,scene){
  const bell=new T.Group(),clapper=new T.Group();
  scene.add(bell);
  bell.add(clapper);
  bell.position.set(-.526,2.642,-2.388);
  const gold=kit.lit('#ffc561'),red=kit.lit('#b4304b'),pearl=kit.lit('#fff7d4');
  const rod=(parent,y,r,l,m)=>kit.rod(0,y,0,r,l,m,parent);
  const bead=(parent,y,r,m)=>kit.mesh(parent,new T.SphereGeometry(r,20,14),m,0,y,0);
  rod(bell,-.144,.0034,.286,red);
  for(const [y,r,m] of [[-.238,.014,gold],[-.266,.018,red],[-.288,.011,gold]])bead(bell,y,r,m);
  const rim=.109,cy=-.408;
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec3 n;
      void main(){
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 n;
      void main(){
        vec3 N=normalize(n);
        float rim=pow(1.-abs(N.z),1.25);
        float glint=pow(max(0.,dot(N,normalize(vec3(-.49,.55,.62)))),42.);
        float stripe=smoothstep(.78,.92,N.x)*smoothstep(-.3,.1,N.y);
        vec3 glass=mix(vec3(.07,.47,.69),vec3(.48,1.,1.),rim);
        gl_FragColor=vec4(glass+glint+stripe,.44+.5*rim+.5*(glint+stripe));
      }`
  });
  const shell=kit.mesh(bell,new T.SphereGeometry(.121,48,32,0,Math.PI*2,0,2.02),glass,0,cy,0);
  shell.renderOrder=4;
  const surface=kit.mesh(bell,new T.SphereGeometry(.122,38,26,Math.PI*.21,Math.PI*.58,.342,1.679),
    new T.MeshBasicMaterial({map:print(600,540,enamel),transparent:true,depthWrite:false}),0,cy,0);
  surface.renderOrder=5;
  for(const [y,r,m] of [[-.461,rim,pearl],[-.454,rim+.004,kit.lit('#49dce1')]]){
    kit.mesh(bell,new T.TorusGeometry(r,.0034,6,48),m,0,y,0).rotation.x=kit.turn;
  }
  for(const [x,y,z,r] of [[-.072,.059,.08,.017],[.068,.069,.077,.008],[-.092,.029,.071,.007]]){
    const b=bead(bell,cy+y,r,pearl);b.position.set(x,cy+y,z);b.scale.x=.52;b.rotation.z=-.52;
  }
  clapper.position.y=-.31;
  rod(clapper,-.129,.0028,.26,red);
  bead(clapper,-.175,.019,gold);
  bead(clapper,-.217,.012,red);
  const paper=new T.PlaneGeometry(.095,.275,5,26);
  const p=paper.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i)/.275;
    p.setZ(i,.023*Math.sin(t*4.85)+p.getX(i)*Math.sin(5.1*t)*.61);
  }
  const tag=kit.mesh(clapper,paper,new T.MeshBasicMaterial({map:print(215,640,ribbon),side:T.DoubleSide}),0,-.386,0);
  return (breeze,angle)=>{
    bell.rotation.z=angle*.183;
    clapper.rotation.z=angle*.49-.06*breeze;
    tag.rotation.y=.14+breeze*.29+angle*.77;
  };
}

export function seaWindow(kit,scene){
  const {box}=kit;
  const trim='#9f5144',wood='#df9664',edge='#ffc27e',dark='#632e41';
  // Two leaves run into the side pockets. The join and the crescent catch
  // travel with the leaves rather than staying printed across the seascape.
  const leaves=[];
  for(const sign of [-1,1]){
    const leaf=new T.Group();
    leaves.push(leaf);
    scene.add(leaf);
    for(const [x,w,z,m] of [[.025,.05,-2.68,trim],[.018,.032,-2.655,wood],[.007,.006,-2.637,edge]]){
      box(x*sign,1.79,z,w,1.736,.028,m,0,leaf);
    }
    box(sign*.031,1.664,-2.614,.043,.118,.019,dark,0,leaf);
    box(sign*.023,1.664,-2.598,.024,.022,.028,edge,0,leaf);
    for(const y of [1.621,1.704])box(sign*.03,y,-2.597,.008,.008,.008,edge,0,leaf);
    box(sign*1.471,1.79,-2.67,.089,1.848,.143,trim);
    box(sign*1.439,1.79,-2.603,.023,1.83,.031,wood);
  }
  for(const [y,d] of [[.906,1],[2.674,-1]]){
    box(0,y,-2.645,3.16,.077,.358,trim);
    box(0,y+.031*d,-2.568,3.22,.032,.251,wood);
    box(0,y+.049*d,-2.588,3.04,.009,.021,edge);
    box(0,y-.035*d,-2.474,3.138,.026,.032,dark);
  }
  const sway=windBell(kit,scene);
  const show=fireworks(kit,scene);
  let opened=false,from=0,fraction=0,started=-Infinity;
  let festival,night=false,fade=-Infinity,initial=0;
  function set(data){
    if(night!==!!data?.style){
      night=!!data?.style;
      if(!festival){
        festival=new T.MeshBasicMaterial({
          map:print(2048,1280,(c,w,h)=>horizon(c,w,h,true,false,true)),
          transparent:true,depthWrite:false,opacity:0
        });
        kit.panel(0,1.79,-2.723,2.89,1.75,festival,0,0,scene);
      }
      initial=festival.opacity;
      fade=performance.now();
    }
    if(opened!==!!data){
      from=fraction;
      opened=!!data;
      started=performance.now();
    }
    show.set(data);
  }
  function advance(now,reduced){
    if(festival){
      const amount=T.MathUtils.smoothstep(now-fade,0,620);
      festival.opacity=T.MathUtils.lerp(initial,+night,amount);
      festival.visible=festival.opacity>0;
      if(amount===1)fade=-Infinity;
    }
    const elapsed=now-started;
    const u=T.MathUtils.smootherstep(elapsed,0,710);
    fraction=T.MathUtils.lerp(from,+opened,u);
    for(const [i,leaf] of leaves.entries())leaf.position.x=(i?1:-1)*1.36*fraction;
    const t=T.MathUtils.clamp((elapsed-180)/2700,0,1);
    const angle=Math.sin(t*16)*Math.pow(1-t,2)*fraction;
    sway(fraction,angle);
    const sparks=show.animate(now,reduced);
    if(elapsed>=(opened?2880:710))started=-Infinity;
    return sparks||Number.isFinite(started)||Number.isFinite(fade);
  }
  return {set,advance,frame:show.frame,level:()=>festival?.opacity??0};
}
