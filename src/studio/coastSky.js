import * as T from 'three';
import { print } from './prints.js';

const tau=Math.PI*2;
export function seeded(seed){
  return ()=> (seed=seed*16807%2147483647)/2147483647;
}

// A panorama in radians. Keep the cloud outlines, headlands and houses
// registered between the two exposures, even when the clock is reversed.
function paintSky(c,w,h,night){
  const horizon=h-70, scale=w/tau, sun=w/2+.134*scale;
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  const polygon=(points,color)=>{
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();
  };
  const disc=(x,y,r,color)=>{
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  };
  function haze(x,y,r,colors){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    rect(x-r,y-r,r*2,r*2,g);
  }
  const grad=c.createLinearGradient(0,0,0,horizon);
  const colors=night?['#080e32','#161c50','#2d3277','#544190','#b46ba4','#ffae99']:
    ['#223767','#5667b4','#9695d6','#ff99a4','#ffb279','#ffda9a'];
  colors.forEach((col,i)=>grad.addColorStop([0,.46,.68,.84,.94,1][i],col));
  rect(0,0,w,h,grad);
  const stars=seeded(392);
  for(let i=0;i<3100;i++){
    const x=stars()*w,y=stars()*horizon,r=.2+stars()**4*1.42;
    c.globalAlpha=(night?.94: .46*Math.max(0,1-y/810))*stars();
    disc(x,y,r,'#fffae9');
    if(i%32===0){
      rect(x-.5,y-r*4,1,r*8,'#fff3d4');rect(x-r*3,y-.5,r*6,1,'#ddffff');
    }
  }
  c.globalAlpha=1;
  haze(sun,horizon-48,540,night?['#c6b5ff79','#ea94dd22','#ffc49100']:['#fffaaf','#ffac70ab','#ffe18e00']);
  // Irregular banks of cumulus, warm light along their lower edges.
  const random=seeded(51);
  function cloud(x,y,len,thickness){
    const lit=night?'#da8ac0':'#ffda98';
    const shade=night?'#302865':'#b06daa';
    const puffs=[];
    const peaks=[random(),random(),random()];
    for(let j=0;j<86;j++){
      const u=j/86,spread=Math.sin(u*Math.PI);
      const r=thickness*spread*(.11+random()*.25)+1;
      const v=spread*(.18+random()*.18)+Math.max(...peaks.map(p=>.58*Math.exp(-((u-p)**2)*35)))*spread;
      puffs.push([x+len*u,y-v*thickness,r]);
    }
    function bank(offset,ink){
      c.beginPath();
      c.ellipse(x+len*.5,y,len*.5,thickness*.115,0,0,tau);
      for(const [dx,dy,r] of puffs){
        c.moveTo(dx+r,dy+offset);c.arc(dx,dy+offset,r,0,tau);
        c.rect(dx-r,dy+offset,r*2,y-dy);
      }
      c.fillStyle=ink;c.fill();
    }
    const g=c.createLinearGradient(0,y-thickness,0,y+thickness*.4);
    g.addColorStop(0,shade);g.addColorStop(.68,night?'#5f448b':'#fa938a');g.addColorStop(1,lit);
    bank(0,g);
    const a=c.globalAlpha;
    c.globalAlpha=a*.67;
    for(const [dx,dy,r] of puffs){
      if(dy+r>y-3)rect(dx-r,y+r*.25,r*2,1.8,lit);
    }
    c.globalAlpha=a;
    for(let j=0;j<42;j++){
      const u=random(),v=random();
      rect(x+u*len*.97-15,y+thickness*(v*.4-.03),len*(.03+random()*.18),.6+random()*2,lit+'79');
    }
  }
  for(let j=0;j<32;j++){
    const x=random()*w,len=48+random()*460,y=horizon-64-random()*383;
    if(x<sun+64&&x+len>sun-70&&y>horizon-192)continue;
    c.globalAlpha=.28+random()*.48;
    cloud(x,y,len,8+random()**2*len*.187);
  }
  c.globalAlpha=1;
  for(let j=0;j<100;j++){
    const x=random()*w,y=horizon-8-random()*245,len=50+random()*224;
    for(let i=0;i<14;i++)rect(x+random()*len,y+random()*11,len*.53*random(),1+2*random(),night?'#ffa6cc15':'#ffe5a72c');
  }
  const cy=horizon-(night?148:111);
  haze(sun,cy,182,night?['#e2eeffce','#9ec4ff58','#e5abff00']:['#fffad9','#ffcf64ab','#ff868000']);
  c.save();
  c.shadowColor=night?'#e6f3ff':'#ffffc6';c.shadowBlur=26;
  disc(sun,cy,night?31:43,night?'#fbf5ff':'#ffffdc');
  c.restore();
  if(night){
    for(const [x,y,s] of [[-9,-12,7],[15,7,9],[4,15,5],[-8,14,3],[0,-10,4]])disc(sun+x,cy+y,s,'#d3caf750');
    for(const [x,y] of [[3061,565],[1461,630],[2365,701]]){
      const g=c.createLinearGradient(x,y,x+112,y-35);
      g.addColorStop(0,'#cfffff');g.addColorStop(1,'#d3fdff00');
      polygon([[x,y],[x+112,y-35],[x+5,y]],g);
      disc(x,y,1.45,'#ffffd5');
    }
  }else{
    for(const [x,y,len] of [[-193,19,211],[-47,31,122],[18,8,81]]){
      rect(sun+x,cy+y,len,2.5,'#ffd48b91');
      rect(sun+x+37,cy+y+4,len*.38,.85,'#fffcbb');
    }
  }
  // The distant snowy summit lives behind the island seen from the car.
  c.save();c.translate(w/2+1.133*scale,horizon+29);
  polygon([[-406,1],[-184,-49],[-114,-78],[-38,-132],[-23,-141],[17,-140],[96,-82],[148,-57],[371,0]],night?'#504c93':'#a575ac');
  polygon([[-224,-37],[-90,-82],[-23,-141],[17,-140],[-36,-85],[-17,-98],[-66,-62]],night?'#826fa9':'#e88e9f');
  polygon([[-120,-75],[-38,-132],[-23,-141],[17,-140],[83,-92],[42,-110],[71,-79],[19,-111],[19,-96],[-10,-117],[-54,-85],[-38,-107],[-93,-76],[-72,-98]],night?'#d5c8fc':'#ffe1cd');
  polygon([[13,-139],[49,-115],[19,-122],[31,-104],[0,-126],[-39,-105]],night?'#968eda':'#e6a6c0');
  c.restore();
  const base=horizon+26;
  for(let layer=0;layer<3;layer++){
    const tone=(night?['#6b5696','#443f7d','#222854']:['#b37aa1','#86659c','#514777'])[layer];
    const heights=[];
    for(let x=-4;x<=w+4;x+=4){
      const a=(x-w/2)/scale;
      const mass=.43+.45*Math.cos(a+.76+layer*1.8)+.13*Math.cos(a*9.2);
      const land=Math.max(0,Math.min(1,(-Math.sin(a)+.08)*4));
      const bay=layer===2?Math.max(0,1-((a-1.77)*3.55)**2)*88:0;
      const y=base-(mass*(75-layer*23)+land*(95+43*Math.cos(a*4))+bay+random()*5+6*Math.cos(a*26+layer))*
        Math.min(1,Math.max(0,Math.abs(a-.43)-.43)*3.23);
      heights.push([x,y]);
    }
    polygon([...heights,[w,h],[0,h]],tone);
    if(layer!==2)continue;
    for(const [x,y] of heights){
      if(y>=base-15)continue;
      if(random()<.4)disc(x,y,2+random()*5,tone);
      if(random()>.42)continue;
      const yy=y+random()*(base-y);
      rect(x,yy,7+random()*15,10,night?'#202047':'#4d426d');
      for(let j=0;j<3;j++)rect(x+j*4,yy+3,2.5,2.3,random()>.35?'#ffc88c':'#ee777d');
    }
  }
  // A slim observation tower on the headland.
  const tower=w/2+1.78*scale;
  rect(tower-4,base-161,8,73,'#43375c');
  rect(tower-11,base-156,22,15,'#544470');
  rect(tower-9,base-153,18,5,'#ffc377');
  rect(tower-1,base-179,2,29,'#423459');
  disc(tower,base-179,1.7,'#ff7674');
  for(let i=0;i<9;i++){
    const x=sun+72+random()*260,y=cy-22+random()*83,r=3+random()*6;
    polygon([[x-r,y-r*.42],[x-r*.42,y-r*.37],[x,y],[x+.46*r,y-r*.34],[x+r,y-r*.27],[x,y+r*.27]],night?'#372b62':'#985673');
  }
}

// The ocean is a ray/plane intersection. Distant glints follow the sun,
// near ripples move past the window together with the pier and boats.
export function coastSky(scene, bend=1.265){
  const sky=night=>print(4096,1024,(c,w,h)=>paintSky(c,w,h,night));
  const day=sky(false), dusk=sky(true);
  day.wrapS=dusk.wrapS=T.RepeatWrapping;
  const shimmer=print(512,512,(c,w,h)=>{
    const r=seeded(21);
    c.fillStyle='#181a21';c.fillRect(0,0,w,h);
    for(let i=0;i<4900;i++){
      const x=r()*w,y=r()*h,len=r()**2*64+2;
      const v=Math.round(45+r()**2*201);
      c.fillStyle='rgb('+v+',0,0)';
      for(const dx of [0,-w])c.fillRect(x+dx,y,len,1+r()*3);
    }
  });
  shimmer.wrapS=shimmer.wrapT=T.RepeatWrapping;
  const uniforms={day:{value:day},night:{value:dusk},ripples:{value:shimmer},
    phase:{value:0},curve:{value:bend},travel:{value:0},wet:{value:0}};
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D day, night, ripples;
      uniform float phase,curve,travel,wet;
      void main(){
        vec3 d=normalize(ray);
        // The track bends around the headland, turning towards the sunset
        // in the middle of the bay. Keep the reflected strip in register.
        float bend=curve*pow(max(0.,sin(travel*.017453293)),3.);
        float a=atan(d.x,-d.z)-bend;
        vec2 uv=vec2(.5+a/6.2831853,.06836+asin(d.y)/1.5707963);
        vec3 color;
        if(d.y>-.04){
          color=mix(texture2D(day,uv).rgb,texture2D(night,uv).rgb,phase);
        }else{
          vec2 p=cameraPosition.xz-d.xz*(cameraPosition.y+1.72)/d.y;
          p.y-=travel;
          float far=1.-smoothstep(.04,.54,-d.y);
          vec2 st=vec2(p.x*.47+p.y*.883,p.y*.47-p.x*.883);
          float v=texture2D(ripples,st*vec2(.027,.063)).r;
          float w=texture2D(ripples,vec2(st.x*.065,st.y*.129+p.y*.062)+v*.022).r;
          float rayDist=length(vec2(sin(a),-cos(a))-vec2(.1336,-.99104));
          float shine=exp(-rayDist*rayDist*3.);
          vec3 nearSea=mix(vec3(.026,.34,.38),vec3(.009,.035,.105),phase);
          vec3 deep=mix(vec3(.086,.225,.422),vec3(.05,.048,.22),phase);
          color=mix(nearSea,deep,far)+(.52*v+.62*w-.148)*mix(vec3(.42,.46,.56),vec3(.12,.19,.29),phase);
          vec3 skyTint=mix(vec3(1.,.43,.33),vec3(.42,.38,.95),phase);
          color=mix(color,skyTint,.45*shine+.08*far+.15*v);
          float line=exp(-rayDist*rayDist*50.);
          float glint=smoothstep(.29,.6,.41*w+v+.32*line);
          color+=mix(vec3(1.,.64,.22),vec3(.36,.64,1.),phase)*line*(.35+2.7*glint);
          color+=vec3(.92,.85,.8)*smoothstep(.79,1.,w+.42*v);
        }
        color=mix(color,color*vec3(.53,.65,.88)+vec3(.019,.022,.04),wet);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  });
  const backdrop=new T.Mesh(new T.SphereGeometry(10,40,24),material);
  backdrop.frustumCulled=false;
  backdrop.renderOrder=100;
  scene.add(backdrop);
  return {
    tint(t,wet){uniforms.phase.value=t;uniforms.wet.value=wet;},
    travel(d){uniforms.travel.value=d;},
    dispose(){day.dispose();dusk.dispose();shimmer.dispose();}
  };
}

// Keep the rain out of the car. The same streaks are held still for reduced
// motion, a photograph, and a return from the wall.
export function shower(scene, pier=false, cabin=false){
  const rand=seeded(81),points=[];
  for(let i=0;i<2200;i++){
    const x=rand()*(pier?24:20)-(pier?10:2.51),y=rand()*11-1.68,z=rand()*36-18;
    // Remove both ends of a streak that can cross the cabin under the roof.
    if(cabin&&x> -2.51&&x<1.99&&z>-.29&&z<4.43)continue;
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
