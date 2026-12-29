import * as T from 'three';
import { print } from './prints.js';
import { createKit } from './kit.js';
import { carX, carZ, coastFrame, coastStops, createJourney } from './coastLayout.js';
import { coastSky, seeded } from './coastSky.js';
import { buildCar } from './coastCar.js';
import { buildStation } from './coastStation.js';

const iron='#31354c', light='#ffedbb', paint='#bf3d38';
function shoreline(scene){
  // Six repeated spans keep the live scene bounded even on a long ride.
  const kit=createKit();
  const {box,rod,cable,lit,mesh,fixed}=kit;
  const lamp=lit('#ffcd7e');
  const random=seeded(836);
  for(let i=0;i<3;i++){
    const z=i*10-10;
    box(-5.062,-1.236,z,4.61,.813,10,'#5b4453');
    for(const x of [carX-.573,carX+.573]){
      box(x,-.672,z,.093,.201,10,iron);
      box(x,-.561,z,.118,.035,10,'#ffc492');
    }
    for(let j=0;j<14;j++)box(carX,-.802,z+j*10/14-4.6,2.21,.126,.217,iron);
    const p=z+.28;
    rod(-6.2,1.888,p,.097,6.77,'#4c4762');
    rod(-6.2,.09,p,.135,1.29,iron);
    for(let j=0;j<4;j++)rod(-6.2,.15+.151*j,p,.136,.072,'#fdc565');
    for(const [y,w,x] of [[4.96,2.19,-6.2],[3.85,3.061,-4.974]]){
      box(x,y,p,w,.078,.083,iron);
      for(const s of [-1,1])rod(x+s*(w/2-.163),y+.097,p,.069,.184,'#a28882');
    }
    box(-5.05,4.39,p,2.746,.044,.041,iron).rotation.z=-.36;
    for(const x of [-7.08,-6.36,-5.5,-3.96]){
      const y=x===-3.96?3.515:5.126;
      cable([[x,y,p],[x,y-(x===-3.96?.03:.37),p+5],[x,y,p+10]],.016,iron);
    }
    // Sloped retaining wall, staggered rows of hillside houses.
    box(-7.8,.27,z,1.4,3.71,10.01,'#645266').rotation.z=.23;
    for(let k=0;k<6;k++){
      const y=-.887+k*.531,x=-7.045-y*.234;
      box(x,y,z,.12,.036,10,'#493952');
      for(let j=0;j<8;j++){
        const a=z-5+j*1.25+(k%2)*.625;
        box(x-.058,y+.262,a,.139,.524,.037,'#453951').rotation.z=.23;
        box(x-.048,y+.233,a+.174,.123,.055,.055,'#a48182');
      }
    }
    box(-7.407,1.933,z,.446,.16,10,'#49384b');
    for(let k=0;k<3;k++)box(-7.35,2.121+k*.27,z,.065,.036,10,iron);
    for(let j=0;j<6;j++)box(-7.34,2.34,z-4.82+j*10/6,.083,.887,.063,iron);
    for(let j=0;j<3;j++){
      const x=-10-j*4.2,base=1.79+j*1.06;
      for(let k=0;k<2;k++){
        const p=z+k*5-2.45+j%2*1.23,h=2+random()*3;
        box(x,base+h/2,p,3.617,h,4.83,['#ebac87','#e9b59a','#a6737e','#a48fa0'][Math.floor(random()*4)]);
        for(const s of [-1,1])box(x,base+h+.31,p+1.24*s,4.08,.163,2.74,iron).rotation.x=.28*s;
        for(let a=-1;a<=1;a++){
          box(x+1.818,base+h-1.04,p+a*1.26,.127,1.19,.92,iron);
          for(let l=0;l<2;l++)box(x+1.888,base+h-1.04,p+a*1.26+l*.417-.211,.034,1.03,.365,random()>.56?lamp:'#615779');
        }
        if(j===0){
          const tree=mesh(fixed,new T.IcosahedronGeometry(1,0),'#214b52',-7.88,2.381,p+1.51);
          tree.scale.set(1.12,1.21+random()*1.49,1.77);
          for(let n=0;n<18;n++){
            const leaf=mesh(fixed,new T.IcosahedronGeometry(1,0),['#14545a','#3e7462','#226760'][n%3],
              -7.22+random()*.57,1.3+random()*1.33,p+1.51+(random()-.5)*3.65);
            leaf.scale.set(.308,.214+random()*.464,.333+random()*.337);
          }
        }
      }
    }
  }
  kit.bake();
  const segments=[-2,-1,0,1,2].map(i=>{
    const obj=i?fixed.clone():fixed;
    obj.position.z=i*30;scene.add(obj);return obj;
  });
  return distance=>{
    for(let j=0;j<segments.length;j++){
      segments[j].position.z=(j-2)*30+((distance+15)%30-15);
    }
  };
}

function vista(scene,id){
  const kit=createKit(),{fixed,box,rod,lit,mesh,panel,turn,glow}=kit;
  const sea=-1.72;
  const r=seeded(85);
  const lamp=lit('#ffeb9d');
  const stones=new T.IcosahedronGeometry(1,0);
  // Clip rocks to the waterline and scatter narrow horizontal reflections
  // on a transparent patch of water, shared by the three hulls.
  const vertices=stones.attributes.position;
  for(let i=0;i<vertices.count;i++)vertices.setY(i,Math.max(-.16,vertices.getY(i)));
  const froth=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:print(768,256,(c,w,h)=>{
    for(let i=0;i<2150;i++){
      const x=r()*w,y=r()*h;
      const edge=Math.hypot((x-w/2)/(.42*w),(y-h/2)/(.39*h));
      if(edge>1.17)continue;
      c.fillStyle=edge<.85?'#24194563':r()>.53?'#ffefc895':'#b7e3fccc';
      c.fillRect(x,y,2+r()*41,1+r()*4);
    }
  })});
  function wake(x,z,width,depth){
    panel(x,sea+.029,z,width,depth,froth,-turn,kit.up);
  }
  if(id!==1){
    wake(0,0,12.65,6.78);
    for(let i=0;i<39;i++){
      const s=r()*.57+.61,t=r()*Math.PI*2,p=r();
      const m=mesh(fixed,stones,i%3?'#635675':'#413952',Math.sin(t)*p*1.79,sea+.122,Math.cos(t)*p*4.42);
      m.scale.set(s,.54+r()*.51,s*1.49);
    }
    box(0,sea+.22,0,1.98,.946,5.47,'#655775');
  }
  if(id===0){
    for(let i=0;i<4;i++){
      mesh(fixed,new T.CylinderGeometry(1.04-.105*i,1.148-.105*i,1.37,24),i===2?paint:'#ffedd2',0,-.352+1.37*i,0);
    }
    for(const [y,rad,h,color] of [[4.497,1.056,.192,iron],[4.96,.665,.836,lamp],[5.391,.854,.139,iron],[5.96,.047,1.1,iron],[6.512,.079,.123,lamp]]){
      rod(0,y,0,rad,h,color);
    }
    mesh(fixed,new T.ConeGeometry(.879,.59,24),paint,0,5.711,0);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      rod(.679*Math.cos(a),4.961,.679*Math.sin(a),.038,.87,iron);
      rod(.983*Math.cos(a),4.803,.983*Math.sin(a),.021,.566,iron);
    }
    mesh(fixed,new T.TorusGeometry(.98,.024,6,24),iron,0,5.093,0).rotation.x=turn;
    box(-1.107,-.231,0,.193,1.641,.701,iron);
    box(-1.205,.237,0,.022,.387,.407,lamp);
    for(let i=0;i<4;i++)box(-1.416-i*.295,-.921-i*.096,0,.323,.188,1.02,'#c2a399');
    for(let j=0;j<2;j++)box(-.976+.14*j,1.031+j*2.17,0,.139,.615,.323,iron);
    panel(-.891,4.975,0,5.429,5.429,glow('#ffa73f',.42),-turn);
  }else if(id===1){
    for(const [x,z,s,color] of [[0,0,1,'#ff8359'],[4,-6,.76,'#5fc9c3'],[5,5,.714,'#ec4673']]){
      wake(x,z,5.32*s,2.126*s);
      box(x,sea+.227*s,z,.93*s,.466*s,3.569*s,'#fcbb83');
      for(let n=0;n<7;n++)box(x-.47*s,sea+.385*s,z+(.476*n-1.428)*s,.04,.098*s,.186*s,iron);
      for(const sign of [-1,1])kit.cable([[x,sea+.5*s,z+1.72*s*sign],[x,sea+5.168*s,z]],.016,iron);
      box(x,sea+.211*s,z,1.012*s,.163*s,3.65*s,iron);
      rod(x,sea+2.843*s,z,.048,5.563*s,iron);
      box(x,sea+5.48*s,z+.39*s,.06,.433*s,.8*s,paint);
      for(const side of [-1,1]){
        const g=new T.BufferGeometry();
        const points=[0,.78,.08*side,0,.78,1.805*side,0,side<0?5.19:4.39,.08*side];
        g.setAttribute('position',new T.Float32BufferAttribute(points.map(v=>v*s),3));
        g.setIndex([0,1,2]);g.computeVertexNormals();
        mesh(fixed,g,new T.MeshBasicMaterial({side:T.DoubleSide,color:side<0?color:light}),x,sea,z);
      }
    }
  }else{
    for(const s of [-1,1]){
      rod(0,1,2.06*s,.245,4.599,paint).rotation.x=-s*.059;
      rod(0,-.603,2.157*s,.299,1.21,iron);
      rod(-.42,.54,3.01*s,.072,2.697,iron);
      box(-.42,1.588,3.01*s,.46,.605,.454,lamp);
      box(-.42,1.944,3.01*s,.689,.121,.684,iron);
      box(-.42,1.265,3.01*s,.551,.077,.547,iron);
      panel(-.69,1.528,3.01*s,2.566,2.561,glow('#ff933d',.64),-turn);
      box(0,3.627,3.02*s,.761,.22,1.692,iron).rotation.x=-s*.16;
      box(0,3.413,2.922*s,.523,.242,1.517,paint).rotation.x=-s*.109;
      for(let j=0;j<3;j++)box(0,1.798+.064*j,s*(j*.59+.343),.091,.476,.114,light).rotation.x=.14;
    }
    kit.cable([[0,2.184,-1.982],[0,1.97,0],[0,2.184,1.982]],.06,'#c28462');
    for(const [y,l,h,w,col] of [[2.28,5.78,.26,.24,paint],[2.81,.251,.913,.268,paint],[3.317,5.22,.243,.512,paint],[3.515,4.967,.219,.788,iron]]){
      box(0,y,0,w,h,l,col);
    }
    box(-.269,2.94,0,.119,.825,.514,'#ffc366');
    box(-.337,2.94,0,.025,.707,.356,iron);
  }
  kit.bake();scene.add(fixed);
  return distance=>{
    const offset=distance-coastFrame(coastStops[id].at).distance;
    const z=carZ+(offset+270)%180-90;
    fixed.visible=Math.abs(z)<77;
    fixed.position.set(id===1?12.9:16.1,0,z);
  };
}

// Keep the rain out of the car. The same streaks are held still for reduced
// motion, a photograph, and a return from the wall.
function shower(scene){
  const rand=seeded(81),points=[];
  for(let i=0;i<2200;i++){
    const x=rand()*20-2.51,y=rand()*11-1.68,z=rand()*36-18;
    points.push(x,y,z,x+.017,y,z+.015);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const clock={value:0},wet={value:0};
  const field=new T.LineSegments(geometry,new T.ShaderMaterial({
    uniforms:{clock,wet},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      void main(){
        vec3 p=position;
        float tip=float(gl_VertexID%2);
        p.y=mod(p.y-clock*(6.1+.89*sin(p.z)),11.)-1.72+tip*.15;
        p.x+=.12*(p.y+1.72);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float wet;
      void main(){gl_FragColor=vec4(.83,.91,1.,.39*wet);}`
  }));
  scene.add(field);
  let held=false,target=0,start=0,from=0;
  return {
    set(on){from=wet.value;target=Number(on);start=performance.now();},
    get wet(){return wet.value;},
    freeze(value){held=value;},
    advance(now,reduced){
      const t=reduced||held||!Number.isFinite(now)?1:T.MathUtils.smoothstep(now-start,0,430);
      if(t===1)from=target;
      wet.value=T.MathUtils.lerp(from,target,t);
      field.visible=wet.value>0;
      clock.value=held||reduced||!Number.isFinite(now)?0:now/1000;
      return from!==target&&t<1;
    },
    visible(){return field.visible&&!held;},
  };
}

export function buildRoom(scene,_,onCoast){
  const sky=coastSky(scene),station=buildStation(scene),doors=buildCar(scene);
  const land=shoreline(scene),places=coastStops.map((_,i)=>vista(scene,i));
  const rain=shower(scene);
  const fill=new T.HemisphereLight(0xffebed,0xffb18a,1.88);
  const sun=new T.DirectionalLight(0xffdaae,2.19);
  sun.position.set(4,5,-2);
  const cabin=new T.PointLight(0xffcc8f,2.7,6,1.4);
  cabin.position.set(carX,2.104,carZ);
  scene.add(fill,sun,cabin);
  const journey=createJourney(at=>{
    const {distance,closed}=coastFrame(at);
    doors(closed);sky.travel(distance);
    station.position.z=distance>90?distance-180:distance;
    station.visible=Math.abs(station.position.z)<77;
    land(distance);
    for(const place of places)place(distance);
  },onCoast);
  const warm=new T.Color(0xffebed),cool=new T.Color(0x9cafff);
  const amber=new T.Color(0xffdaae),moon=new T.Color(0x878fff);
  const evening=new T.Color(0xffb18a),blue=new T.Color(0x6a5d93);
  let goal=0,phase=0,last=0;
  function tint(){
    const t=phase,wet=rain.wet;
    sky.tint(t,wet);
    fill.color.lerpColors(warm,cool,t);
    fill.groundColor.lerpColors(evening,blue,t);
    fill.intensity=1.97-.42*t-.32*wet;
    sun.color.lerpColors(amber,moon,t);
    sun.intensity=2.34-1.39*t-.55*wet;
    cabin.intensity=2.7+4.27*t;
  }
  return {
    journey,rain,
    update(look){goal=look;last=performance.now();tint();},
    seatChanged(seated){if(!seated)journey.seek(0);},
    animate(now){
      if(!Number.isFinite(now))phase=goal;
      else if(phase!==goal){
        phase+=Math.sign(goal-phase)*Math.min(Math.abs(goal-phase),Math.max(0,now-last)/780);
        last=now;
      }
      tint();
      const moving=journey.running;
      journey.advance(now);
      // Allow one sharp, full-resolution frame when the train comes to rest.
      return moving||phase!==goal;
    },
    dispose:sky.dispose
  };
}
