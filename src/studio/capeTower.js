import * as T from 'three';
import { createKit } from './kit.js';
import { cream, letter, enamel } from './coastArt.js';
import { towerX,towerZ,galleryY,vessel } from './capeLayout.js';

const rail='#263754',brass='#e9a250',paint='#c73b3c',white='#ffecc9',iron='#405172';
export function buildTower(scene){
  const kit=createKit(),{fixed,mesh,box,rod,panel,shadow,lit,turn,glow,cable}=kit;
  const lamp=lit('#ffc677'),beacon=lit('#fff8b8');
  const metal=lit('#b87d58');
  const disk=(y,r,h,ink)=>rod(0,y,0,r,h,ink);
  const ring=(y,r,w,col)=>mesh(fixed,new T.TorusGeometry(r,w,6,52),col,0,y,0).rotation.x=turn;
  const cone=(y,t,b,h,col)=>mesh(fixed,new T.CylinderGeometry(t,b,h,48),col,0,y,0);
  shadow(0,0,0,6.25,6.25);
  disk(.2,1.833,.4,iron);
  disk(.41,1.799,.131,white);
  cone(3.161,1.145,1.721,5.426,white);
  for(let i=0;i<19;i++){
    const y=.52+i*.277;
    ring(y,1.721-(y-.448)*.106,.008,'#ceaa98');
  }
  cone(4.424,1.246,1.403,1.429,paint);
  for(const y of [3.74,3.82,5.038,5.111])ring(y,1.73-(y-.448)*.106,.024,'#fb7847');
  for(let i=0;i<3;i++){
    const z=2.094-.165*i;
    box(0,.086+i*.121,z,1.76-i*.12,.172,.476,iron);
    box(0,.153+i*.121,z+.156,1.763-i*.12,.034,.169,white);
  }
  box(0,1.492,1.517,1.333,2.229,.293,rail);
  box(0,1.471,1.674,1.174,2.12,.1,'#166e72');
  for(let j=0;j<9;j++)box(j*.126-.504,.995,1.728,.112,1.059,.023,'#20827b');
  for(const s of [-1,1]){
    box(s*.255,1.96,1.73,.463,.714,.044,lamp);
    box(s*.49,1.884,1.76,.025,1.041,.055,brass);
  }
  box(0,1.96,1.76,.988,.037,.033,rail);
  box(.396,1.226,1.795,.048,.262,.095,brass);
  box(0,2.655,1.539,1.619,.101,.824,rail);
  box(0,2.564,1.853,1.505,.095,.066,paint);
  const plaque=enamel(768,268,(c,w,h)=>{
    c.fillStyle='#113752';c.fillRect(0,0,w,h);
    c.strokeStyle=cream;c.lineWidth=8;c.strokeRect(10,10,w-20,h-20);
    letter(c,'白　灯　塔',384,153,129,cream,'serif');
    letter(c,'S H I R O    /    1 9 6 4',384,223,41,'#f6bd6f','monospace');
  });
  panel(0,3.114,1.49,1.39,.485,plaque);
  // Portholes in three directions with deep inset trim.
  for(let i=0;i<4;i++){
    const a=i*turn,x=Math.sin(a),z=Math.cos(a),y=i===0?4.426:2.187;
    const r=i===0?1.338:1.542;
    mesh(fixed,new T.TorusGeometry(.256,.058,8,24),cream,x*(r+.042),y,z*(r+.042)).rotation.y=a;
    mesh(fixed,new T.CircleGeometry(.253,32),i===2?rail:lamp,x*(r+.049),y,z*(r+.049)).rotation.y=a;
    for(const [w,h] of [[.029,.47],[.462,.032]])box(x*(r+.059),y,z*(r+.059),w,h,.037,rail,a);
  }
  // A square external gallery around the cylindrical lantern house.
  cone(5.731,1.855,1.13,.547,rail);
  disk(5.971,2.063,.146,white);
  const deck=galleryY;
  box(0,deck-.124,0,4.716,.236,4.716,rail);
  for(let i=0;i<26;i++)box(0,deck-.006,i*.178-.178*12.5,4.605,.011,.17,i%3?'#ad7257':'#b77c61');
  for(let j=0;j<4;j++){
    const a=j*turn,x=Math.sin(a),z=Math.cos(a);
    const edge=(u,y,d,w,h,l,col)=>box(x*d+z*u,y,z*d-x*u,w,h,l,col,a);
    edge(0,deck-.068,2.36,4.722,.129,.04,brass);
    for(let k=0;k<5;k++){
      const u=k*.916-1.832;
      edge(u,deck+.457,2.286,.037,.931,.044,rail);
      edge(u,deck+.057,2.286,.103,.112,.094,iron);
      edge(u,deck+.948,2.286,.066,.064,.064,brass);
      if(k!==2){
        // Anchor each diagonal brace on the round tower below the square deck.
        const tip=new T.Vector3(x*2.21+z*u,deck-.166,z*2.21-x*u);
        const base=new T.Vector3(tip.x,0,tip.z).setLength(1.17);
        base.y=5.17;
        const mid=tip.clone().lerp(base,.5),dir=tip.sub(base);
        const brace=box(mid.x,mid.y,mid.z,.134,dir.length(),.152,rail);
        brace.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      }
    }
    for(const [dy,col] of [[.291,rail],[.58,rail],[.906,brass]])edge(0,deck+dy,2.286,4.619,.035,.04,col);
    edge(2.283,deck+.504,2.283,.094,1.031,.098,iron);
    edge(2.283,deck+1.049,2.283,.13,.083,.13,lamp);
  }
  disk(6.659,1.226,.879,white);
  disk(7.084,1.275,.154,iron);
  disk(7.796,.389,1.267,beacon);
  for(let i=0;i<22;i++)disk(7.228+i*.052,.468-.006*Math.abs(i-11),.027,i%4?lamp:beacon);
  for(let i=0;i<14;i++){
    const x=Math.cos(i*Math.PI/7)*1.146,z=Math.sin(i*Math.PI/7)*1.146;
    rod(x,7.798,z,.04,1.337,rail);
    rod(x,7.225,z,.068,.17,brass);
  }
  for(const y of [7.266,7.794,8.38])ring(y,1.151,.019,metal);
  disk(8.493,1.367,.169,rail);
  cone(8.94,.244,1.411,.771,paint);
  disk(8.612,1.424,.093,'#e46546');
  disk(9.38,.265,.157,brass);
  disk(9.927,.034,1.293,iron);
  disk(10.54,.072,.102,lit('#ff9d61'));
  box(0,10.041,0,.981,.046,.051,brass);
  for(const s of [-1,1])box(.414,10.04+s*.07,0,.212,.052,.047,brass).rotation.z=-s*.593;
  box(-.36,10.042,0,.182,.263,.063,brass);
  for(const s of [-1,1])cable([[s*1.184,8.58,0],[s*.48,9.083,0],[0,9.46,0]],.022,rail);
  kit.bake();
  fixed.position.set(towerX,0,towerZ);scene.add(fixed);

  const lens=new T.Vector3(towerX,7.793,towerZ),target=new T.Vector3(),axis=new T.Vector3(0,-1,0);
  const flare=new T.Sprite(new T.SpriteMaterial({map:glow('#fff',1).map,color:0xffaf51,blending:T.AdditiveBlending,depthWrite:false}));
  const beam=new T.Mesh(new T.CylinderGeometry(.24,2.38,1,40,1,true),new T.ShaderMaterial({
    uniforms:{strength:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying float fade;
      void main(){fade=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float strength;varying float fade;
      void main(){
        float opacity=strength*(.26+.74*fade)*smoothstep(0.,.17,fade);
        gl_FragColor=vec4(1.,.785,.46,opacity);
      }`
  }));
  const pool=panel(0,-1.697,0,6,5,glow('#ffa957',.63),0,-turn,scene);
  scene.add(beam,flare);
  return (at,night)=>{
    const {x,z}=vessel(at);
    // When at rest the light grazes the mouth of the harbour. On signal
    // it sweeps towards the boat and follows it all the way to the berth.
    const lock=T.MathUtils.smoothstep(at,0,.122);
    target.set(x+15.4*(1-lock),-1.72,z+17*(1-lock));
    pool.position.set(target.x,-1.699,target.z);
    target.sub(lens);
    const length=target.length(),power=.38+night*.55+.23*lock;
    beam.position.copy(lens).addScaledVector(target,.5);
    beam.scale.y=length;
    beam.quaternion.setFromUnitVectors(axis,target.normalize());
    beam.material.uniforms.strength.value=power*.172;
    flare.position.copy(lens).addScaledVector(target,.382);
    flare.scale.setScalar(4.4+2.5*power);
    pool.material.opacity=power*.62;
  };
}
