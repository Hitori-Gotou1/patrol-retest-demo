import * as T from 'three';
import { print } from './prints.js';
import { seeded } from './coastSky.js';

const {PI,cos,sin}=Math,tau=PI*2;

// Paint a bank of cumulus from its shadow to its scalloped sunlit edge.
// A shared atlas keeps the distant clouds out of the draw call budget.
function cloud(c,rand,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  const lobes=[];
  for(let j=0;j<14;j++){
    const u=rand()*1.52-.76;
    const h=.14+(.94-Math.abs(u))*(.08+.5*rand());
    lobes.push([u,-.66*h,.14+rand()*.16,h*.76]);
  }
  lobes.sort((a,b)=>a[1]-b[1]);
  function puff(x,y,w,h,ink){
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
  }
  const g=c.createLinearGradient(0,-.655,.046,.113);
  for(const [v,t] of [[0,'#fffaf2'],[.32,'#fffef4'],[.62,'#ffdbca'],[.85,'#c4c8f4'],[1,'#88b9f0']])g.addColorStop(v,t);
  for(const [u,v,w,h] of lobes){
    for(let i=0;i<16;i++){
      const a=i/16*tau,rad=.04+rand()*.055;
      puff(u+cos(a)*w,v+sin(a)*h,rad,rad*.76,g);
    }
    puff(u,v,w,h,g);
    puff(u+w*.12,v+h*.2,w*.91,h*.86,'#9d94e518');
  }
  for(let j=0;j<60;j++){
    const u=rand()*1.94-.97,h=rand()*.138;
    puff(u,h-.073,.086+rand()*.189,.013+.05*rand(),h>.071?'#85bff56a':'#d2dbff73');
  }
  c.restore();
}

function panorama(c,w,h){
  const rand=seeded(481);
  c.fillStyle='#000';c.fillRect(0,0,w,h);
  for(let i=0;i<4800;i++){
    const x=rand()*w,y=rand()*h*.54,r=rand()**4*1.17+.45;
    c.fillStyle=i%8?'#ccdfff':'#ffd3a4';
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    if(i%29===0){
      const grad=c.createRadialGradient(x,y,0,x,y,14);
      grad.addColorStop(0,'#fff');grad.addColorStop(.27,'#859aff78');grad.addColorStop(1,'#608de000');
      c.fillStyle=grad;c.fillRect(x-14,y-14,28,28);
      c.fillStyle='#fff';c.beginPath();
      for(let j=0;j<8;j++){
        const a=j*PI/4,r=j%2?1.71:6;
        c.lineTo(x+cos(a)*r,y+sin(a)*r*1.27);
      }
      c.fill();
    }
  }
}

function backdrop(c,w,h){
  const rand=seeded(930);
  for(let i=0;i<90;i++){
    const x=rand()*w,y=h*.529+rand()*h*.042;
    const r=i<15?264+rand()*183:56+rand()*144;
    c.globalAlpha=i<15?.88:.75;
    cloud(c,rand,x,y,r);
  }
  c.globalAlpha=.53;
  for(let i=0;i<300;i++){
    const x=rand()*w,y=h*(.27+rand()*.2);
    c.fillStyle='#fffced';c.beginPath();c.ellipse(x,y,2+rand()**3*125,rand()**4*4+.61,-.017,0,tau);c.fill();
  }
  // Stitch the longitude seam outside the central view.
  c.globalCompositeOperation='destination-in';
  const edge=c.createLinearGradient(0,0,w,0);
  for(const x of [0,.05,.95,1])edge.addColorStop(x,x===0||x===1?'transparent':'#fff');
  c.fillStyle=edge;c.fillRect(0,0,w,h);
}

export function heavens(scene){
  const stars=print(3072,1536,panorama),cirrus=print(4096,2048,backdrop);
  stars.colorSpace=cirrus.colorSpace=T.NoColorSpace;
  const dusk={value:0},arc={value:0};
  const dome=new T.Mesh(new T.SphereGeometry(10,32,20),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    uniforms:{dusk,arc,stars:{value:stars},cirrus:{value:cirrus}},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D stars,cirrus;
      uniform float dusk,arc;
      void main(){
        vec3 d=normalize(ray);
        float a=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
        vec2 uv=vec2(a/6.283185+.5,h/3.14159+.5);
        vec3 day=mix(vec3(.41,.67,.93),vec3(1.,.795,.718),smoothstep(-.52,-.015,h));
        day=mix(day,vec3(.244,.784,1.),smoothstep(.006,.38,h));
        day=mix(day,vec3(.036,.19,.641),smoothstep(.155,1.1,h));
        vec3 night=mix(vec3(.527,.247,.527),vec3(.021,.043,.203),smoothstep(-.201,.465,h));
        float band=h-.32-.087*sin(a*5.)-.046*sin(11.*a);
        night+=vec3(.014,.406,.557)*exp(-abs(band)*5.)*(.64+.16*cos(a*39.)+.126*sin(a*89.));
        night+=texture2D(stars,uv).rgb*smoothstep(-.02,.18,h);
        vec3 col=mix(day,night,dusk);
        vec4 cloud=texture2D(cirrus,uv);
        col=mix(col,cloud.rgb*mix(vec3(1.),vec3(.405,.39,.747),dusk),cloud.a*.88);
        float r=length(d-normalize(vec3(.143,.276,-1.)));
        col+=mix(vec3(.875,.465,.182),vec3(.365,.214,.29),dusk)*exp(-r*6.);
        float cut=smoothstep(.074,.081,length(d-normalize(vec3(.181,.306,-1.))));
        float light=mix(1.,cut,dusk);
        col+=vec3(.95,.71,.45)*exp(-abs(r-.081)*46.)*light;
        col=mix(col,vec3(1.,.996,.854),light*(1.-smoothstep(.078,.082,r)));
        if(arc>0. && d.z<0.){
          float u=(length(vec2(d.x,d.y+.094))-.509)*10.;
          vec3 dye=.53+.47*cos(vec3(0.,-2.,-4.1)+5.12*(u-.39));
          float cover=arc*smoothstep(-.083,.173,h)*(1.-smoothstep(.345,.625,abs(u)));
          col=mix(col,dye,cover*.62)+(.115+dusk*.27)*exp(-abs(u)*2.)*arc*smoothstep(-.065,.139,h);
        }
        gl_FragColor=vec4(col,1.);
      }`
  }));
  dome.frustumCulled=false;dome.renderOrder=80;scene.add(dome);

  // Near clouds have individual depths and scroll past at different speeds.
  const rand=seeded(188);
  const wisps=print(768,384,c=>{
    cloud(c,rand,373,296,286);
    const fade=c.createLinearGradient(0,263,0,360);
    fade.addColorStop(0,'#fff');fade.addColorStop(1,'transparent');
    c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,768,384);
  });
  const tint=new T.Color('#746da5'),cream=new T.Color('#fffdfc');
  const sheet=new T.SpriteMaterial({map:wisps,transparent:true,depthWrite:false,opacity:.92});
  for(let i=0;i<46;i++){
    const a=tau*rand(),wide=i<26;
    const r=wide?82+rand()*145:rand()*95;
    const piece=new T.Sprite(sheet);
    const w=wide?64+rand()*107:24+rand()*69;
    piece.scale.set(w,w*(.151+rand()*.225),1);
    piece.position.set(sin(a)*r,wide?-20-rand()*18:-29-rand()*15,r*cos(a));
    scene.add(piece);
  }
  return {
    set(t,reveal){
      dusk.value=t;arc.value=reveal;
      sheet.color.lerpColors(cream,tint,t);
    },
    dispose(){stars.dispose();cirrus.dispose();}
  };
}
