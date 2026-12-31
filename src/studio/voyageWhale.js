import * as T from 'three';
import { seeded } from './coastSky.js';
import { batch } from './kit.js';
import { print } from './prints.js';

const water=-1.72,tau=Math.PI*2;
const clamp=t=>T.MathUtils.clamp(t,0,1);

// Each section is [along, centre, height, width, lift]. The trunk runs
// along X. For the flippers and flukes the same sections run across Z.
function loft(sections,across=0){
  const verts=[],uv=[],index=[];
  const steps=sections.length*4,n=40;
  const curves=[0,1,2,3,4].map(i=>new T.CatmullRomCurve3(
    sections.map((p,j)=>new T.Vector3(p[i]??0,j,0)),false,'catmullrom',.42));
  for(let i=0;i<=steps;i++){
    const [x,offset,h,w,lift]=curves.map(c=>c.getPoint(i/steps).x);
    for(let j=0;j<=n;j++){
      const a=tau*(j/n-.25);
      const y=Math.sin(a)*h,z=Math.cos(a)*w;
      if(across)verts.push(offset+z,y+lift,x*across);
      else verts.push(x,y+offset,z);
      uv.push(i/steps,1-j/n);
      if(!i||!j)continue;
      const v=i*(n+1)+j;
      if(across!==1)index.push(v,v-n-1,v-1,v-1,v-n-1,v-n-2);
      else index.push(v,v-1,v-n-1,v-1,v-n-2,v-n-1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);geometry.computeVertexNormals();
  return geometry;
}
function skin(c,w,h){
  const rand=seeded(22);
  const g=c.createLinearGradient(0,0,0,h);
  for(const [stop,color] of [[0,'#62a5b8'],[.25,'#285278'],[.41,'#123256'],[.5,'#346284'],
    [.59,'#123256'],[.75,'#285278'],[1,'#62a5b8']])g.addColorStop(stop,color);
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(const side of [0,1]){
    c.save();
    if(side){c.translate(0,h);c.scale(1,-1);}
    for(let i=0;i<27;i++){
      const x=rand()*w,y=.22*h+rand()*h*.175;
      c.fillStyle='#85c3cf21';c.beginPath();c.ellipse(x,y,68*rand()+8,3+rand()*11,-.19,0,tau);c.fill();
    }
    for(let i=0;i<16;i++){
      const v=(16-i)/16;
      c.beginPath();c.moveTo(w*.322,0);
      c.bezierCurveTo(w*.44,0,w*.484,h*.235*v,w*.719,h*.207*v);
      c.quadraticCurveTo(w*.83,h*.177*v,w,h*.267*v);
      c.lineTo(w,0);
      c.fillStyle=i===0?'#091935':i===1?'#afcfdb':'#f5edd7';
      c.fill();c.strokeStyle=i===0?'#0e172d':'#6a9aab';c.lineWidth=i===0?8:2.6;c.stroke();
    }
    for(let j=0;j<860;j++){
      const x=rand()*w,v=.226+rand()**2*.22;
      c.fillStyle=j%3?'#ace5ef66':'#f1ffffb2';
      c.beginPath();c.ellipse(x,h*v,.55+rand()*3.21,.3+rand()*1.84,0,0,tau);c.fill();
    }
    c.restore();
  }
}

// The sky renders the distant water analytically, without a depth plane.
// Clip only the animal, keeping both sides of the flukes lit as it rolls.
function paint(color,map,phase){
  const material=new T.MeshLambertMaterial({color,map,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.nightSea=phase;
    shader.vertexShader='varying float height;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nheight=(modelMatrix*vec4(transformed,1.)).y;');
    shader.fragmentShader='varying float height;uniform float nightSea;\n'+shader.fragmentShader
      .replace('#include <clipping_planes_fragment>','if(height < -1.72) discard;')
      .replace('#include <opaque_fragment>',`
        float edge=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
        outgoingLight+=edge*mix(vec3(.68,.43,.14),vec3(.23,.75,1.),nightSea);
        outgoingLight+=diffuseColor.rgb*(.22+.35*nightSea);
        #include <opaque_fragment>`);
  };
  return material;
}
function animal(scene,phase){
  const body=new T.Group(),tail=new T.Group(),fins=[];
  const navy=paint(0x16365a,null,phase),ivory=paint(0xfff5d9,null,phase);
  const black=paint(0x030d20,null,phase),blue=paint(0x457998,null,phase);
  function add(parent,shape,ink,x=0,y=0,z=0){
    const obj=new T.Mesh(shape,ink);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const trunk=loft([[-5.24,0,.14,.16],[-4.71,.02,.285,.29],[-3.9,.11,.472,.407],[-2.81,.216,.794,.596],
    [-1.57,.14,1.14,.885],[-.52,.04,1.39,1.204],[.39,.052,1.476,1.38],[1.48,.071,1.44,1.396],
    [2.67,.024,1.292,1.31],[3.76,-.014,1.007,1.147],[4.61,-.06,.714,.841],
    [5.16,-.081,.456,.547],[5.459,-.101,.211,.276],[5.54,-.115,.011,.012]]);
  add(body,trunk,paint(0xffffff,print(1536,768,skin),phase));
  add(body,loft([[-3.43,1.605,.01,.013],[-3.01,1.211,.314,.124],[-2.52,.916,.311,.211],[-1.63,1.127,.041,.031]]),navy);
  const bead=new T.SphereGeometry(1,10,7);
  for(const side of [-1,1]){
    const fin=new T.Group();fins.push(fin);
    add(fin,loft([[0,0,.14,.32],[.53,-.03,.244,.413],[1.26,-.32,.198,.556],
      [2.13,-.94,.17,.649],[2.83,-1.68,.12,.451],[3.26,-2.387,.069,.291],[3.41,-2.78,.01,.011]],side),ivory);
    add(fin,loft([[0,0,.086,.28,.11],[.53,-.08,.122,.388,.14],[1.26,-.387,.116,.497,.106],
      [2.13,-1.05,.108,.549,.077],[2.83,-1.81,.071,.32,.044],[3.26,-2.6,.006,.021,.027]],side),navy);
    for(const [z,x] of [[.68,.366],[1.12,.238],[1.51,.095],[1.92,-.15],[2.24,-.418],[2.58,-.839]])
      add(fin,bead,ivory,x,0,z*side).scale.set(.114,.081,.16);
    batch(fin);
    fin.position.set(1.61,-.42,side*1.066);
    add(tail,loft([[0,-.31,.245,.303],[.46,-.484,.196,.646],[1.14,-.626,.182,.681,.16],
      [1.78,-.929,.138,.548,.282],[2.27,-1.271,.081,.326,.372],[2.631,-1.75,.01,.012,.46]],side),navy);
    add(tail,loft([[.284,-.546,.03,.051,-.18],[.73,-.651,.065,.431,-.142],[1.399,-.82,.068,.472,.077],
      [1.873,-1.133,.049,.334,.216],[2.41,-1.514,.011,.021,.33]],side),ivory);
    add(body,bead,black,2.19,-.167,side*1.351).scale.set(.161,.12,.051);
    add(body,bead,ivory,2.223,-.129,side*1.398).scale.set(.039,.039,.016);
    for(const [x,y,z] of [[3.56,.83,.65],[3.98,.645,.646],[4.45,.439,.636],[4.91,.248,.554],[5.24,.125,.368],[5.41,.075,.174]])
      add(body,bead,blue,x,y,z*side).scale.set(.119,.084,.107);
  }
  // Merge in local coordinates before attaching the movable joints.
  batch(body);batch(tail);
  tail.position.set(-4.7,.019,0);
  body.add(tail,...fins);scene.add(body);
  return (x,y,turn,pitch,roll,t)=>{
    body.visible=t<.98;
    body.position.set(x,water+y,-19.25);
    body.rotation.set(roll,turn,pitch,'YZX');
    tail.rotation.z=-.31*Math.sin(14*t)-.14;
    fins.forEach((fin,i)=>fin.rotation.x=(i?1:-1)*(.42+.45*Math.sin(t*15-1.37)));
  };
}

// Seeded ballistic fans. Evaluate from the absolute shot time so rewinding,
// a saved photo and reduced motion all produce the same drops and ripples.
function foam(scene,phase){
  const rand=seeded(217);
  const vertices=[],motion=[],seeds=[];
  for(const [start,x,radius,speed,height,count,span] of [
    [-.06,-2.1,.19,.41,4.7,590,.136],[.248,-3.07,1.14,2.22,5.39,1640,.225],
    [.397,-3.83,.57,1.63,3.37,840,.16],[.62,3.46,1.73,3.04,6.39,2070,.14],
    [.683,.22,.86,2.96,4.86,1100,.113],[.827,1.18,.45,1.67,2.59,539,.097]]){
    for(let i=0;i<count;i++){
      const a=rand()*tau,u=Math.cos(a),v=Math.sin(a),d=radius*(rand()+.3);
      vertices.push(x+u*d,water,-19.25+v*d);
      const r=speed*(.18+rand());
      motion.push(u*r,height*(.42+rand()*.67),v*r);
      seeds.push(start+rand()*span,.027+rand()**2*.136);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('velocity',new T.Float32BufferAttribute(motion,3));
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,2));
  const clock={value:0};
  const drops=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clock,phase},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec3 velocity;
      attribute vec2 seed;
      varying float life;
      void main(){
        float age=(clock-seed.x)*9.2;
        vec3 p=position+velocity*age;
        p.y-=3.67*age*age;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        life=smoothstep(-1.75,-1.34,p.y);
        if(age<0.||p.y< -1.72)gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=clamp(seed.y*420./(-mv.z),1.,13.);
      }`,
    fragmentShader:`
      uniform float phase;
      varying float life;
      void main(){
        float r=length(gl_PointCoord-.5);
        vec3 tint=mix(vec3(1.,.96,.8),vec3(.16,1.,1.),phase);
        gl_FragColor=vec4(tint+.4*(1.-2.*r),life*(1.-smoothstep(.24,.5,r)));
        #include <colorspace_fragment>
      }`
  }));
  drops.frustumCulled=false;scene.add(drops);
  const rings=print(640,640,(c,w)=>{
    c.translate(w/2,w/2);
    for(let i=0;i<970;i++){
      const radius=rand()*289;
      const a=rand()*tau;
      c.beginPath();c.arc(0,0,radius,a,a+rand()*.22);
      c.lineWidth=rand()*4.67+1;
      c.strokeStyle='rgba(255,255,255,'+(1-radius/325)*rand()+')';c.stroke();
    }
  });
  function patch(x,z,w,h){
    const mat=new T.MeshBasicMaterial({map:rings,transparent:true,depthWrite:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(x,water+.023,z);
    scene.add(mesh);return mesh;
  }
  const fans=[[-.085,-2.21],[.24,-3.15],[.604,2.94],[.804,.86]].map(
    ([start,x])=>({start,mesh:patch(x,-19.25,19,15)}));
  const trails=[patch(-2.72,3,3.16,19),patch(2.72,3,3.16,19),patch(0,12,8,29)];
  const white=new T.Color(0xffecd9),cyan=new T.Color(0x3deeff);
  return (t,speed,distance)=>{
    clock.value=t;drops.visible=t>=0;
    for(const {mesh,start} of fans){
      const age=(t-start)/.41;
      mesh.visible=t>=0&&age>0&&age<1;
      mesh.scale.setScalar(.124+age*1.22);
      mesh.material.opacity=1.4*(1-clamp(age));
    }
    trails.forEach((mesh,i)=>{
      mesh.visible=speed>0;
      mesh.material.opacity=.84*speed;
      mesh.rotation.z=i===2?0:(i?1:-1)*(.092+.036*Math.sin(distance*.93));
    });
    for(const {mesh} of fans)mesh.material.color.lerpColors(white,cyan,phase.value);
    for(const mesh of trails)mesh.material.color.lerpColors(white,cyan,phase.value);
  };
}

// Time, displacement, height above water, heading, pitch and roll.
const poses=[
  [0,-4.45,-1.148,-.14,.064,.02],[.093,-3.62,-1.04,-.15,-.026,.07],
  [.169,-3.51,-3.41,-.23,-.11,.02],[.226,-4.15,-6.04,-.36,.937,-.33],
  [.318,-3.76,-3.16,-.45,1.142,-.369],[.424,-2.4,1.736,-.403,1.029,-.61],
  [.5,-1.21,3.049,-.39,.737,-.713],[.547,-.317,3.22,-.35,.54,-.82],
  [.612,1.073,2.042,-.28,.114,-.72],[.682,2.33,-.674,-.174,-.413,-.45],
  [.739,2.36,-2.438,-.513,-.39,-.22],[.804,1.51,-2.832,-1.128,-.721,.054],
  [.858,1.278,-3.076,-1.385,-1.161,.126],[.923,1.91,-4.28,-1.469,-1.24,.04],
  [1,2.53,-8.16,-1.514,-1.439,0]
];
export function buildWhale(scene){
  const phase={value:0},pose=animal(scene,phase),spray=foam(scene,phase);
  const splines=poses[0].slice(1).map((_,i)=>new T.CatmullRomCurve3(
    poses.map(p=>new T.Vector3(p[i+1],0,0)),false,'catmullrom',.41));
  const temp=new T.Vector3();
  let previous;
  return (t,speed,distance,night)=>{
    phase.value=night;
    if(t!==previous){
      previous=t;
      const i=poses.findIndex(p=>p[0]>=t);
      const u=i<=0?0:(i-1+(t-poses[i-1][0])/(poses[i][0]-poses[i-1][0]))/(poses.length-1);
      pose(...splines.map(c=>c.getPoint(u,temp).x),t<0?1:t);
    }
    spray(t,speed,distance);
  };
}
