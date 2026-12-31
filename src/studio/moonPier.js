import * as T from 'three';
import { createKit } from './kit.js';
import { cream, letter, enamel } from './coastArt.js';
import { trackLength, arrival } from './moonLayout.js';

const blue='#14364c',gold='#e39c4e',red='#a53834',wood='#743431';
const {sin,PI}=Math;
function name(c,w,h){
  c.fillStyle=cream;c.fillRect(0,0,w,h);
  c.fillStyle=blue;c.fillRect(0,255,w,104);
  c.fillStyle=gold;c.fillRect(0,241,w,14);
  letter(c,'星 見 台',380,157,143,blue,'serif');
  letter(c,'H O S H I M I D A I',380,217,32);
  letter(c,'←  海月駅',141,319,41,cream);
  letter(c,'✦　09',644,319,41,cream);
}
export function pier(scene){
  const k=createKit(),{fixed,mesh,box,rod,panel,cable,lit,glow,shadow,turn}=k;
  const light=lit('#ffe4a8'),halo=glow('#ff9647',.67);
  box(5.312,-.298,0,7.533,.502,12.32,blue);
  for(let i=-21;i<=21;i++){
    box(5.312,-.036,.286*i,7.53,.066,.281,['#a36145','#9a593f','#894640'][(i+21)%3]);
  }
  for(const x of [1.742,1.86,8.775])box(x,.002,0,.052,.01,12.192,gold);
  for(const s of [-1,1]){
    for(const y of [.151,.629,.812]){
      box(5.334,y,6.042*s,7.5,.051,.058,blue);
    }
    box(5.334,.854,6.042*s,7.5,.055,.092,gold);
    for(let i=0;i<=30;i++){
      const x=1.605+i*.246;
      rod(x,.397,6.042*s,i%5?.013:.032,.841,blue);
      if(i%5===0)rod(x,.898,6.042*s,.054,.062,light);
    }
  }
  for(const y of [.151,.629,.812,.854])box(9,y,0,.067,.055,12.09,y===.854?gold:blue);
  for(let i=-20;i<=20;i++)rod(9,.397,i*.3,i%5?.016:.038,.84,blue);
  for(const [x,z] of [[2.37,-5.39],[8.52,-4.93],[8.835,5.687],[2.178,5.881]]){
    for(const [y,r,h,tint] of [[.167,.15,.335,blue],[.36,.136,.047,gold],[1.61,.068,2.54,blue],
      [2.297,.119,.163,gold],[2.429,.167,.088,blue],[2.762,.175,.594,light],[3.06,.244,.082,gold],[3.301,.026,.424,gold]]){
      rod(x,y,z,r,h,tint);
    }
    for(const s of [-1,1])box(x+.179*s,2.733,z,.038,.526,.053,blue);
    mesh(fixed,new T.ConeGeometry(.358,.322,8),blue,x,3.19,z);
    mesh(fixed,new T.OctahedronGeometry(.083),light,x,3.527,z);
    panel(x,2.772,z+.189,2.387,2.387,halo);
    panel(x-.189,2.772,z,2.387,2.387,halo,-turn);
    shadow(x,0,z,1.025,1.124);
  }
  cable([[8.54,2.331,-4.93],[8.867,2.03,-2.73],[9,1.85,.244],[8.896,2.03,3.55],[8.835,2.331,5.68]],.014,blue);
  for(let i=-6;i<7;i++){
    const y=1.806+i*i*.0098;
    rod(8.923,y,.723*i+.318,.008,.245,gold);
    mesh(fixed,new T.OctahedronGeometry(.073),light,8.923,y-.147,.723*i+.318).scale.y=1.63;
  }
  for(const s of [-1,1]){
    box(4.23+s*1.01,.264,4.86,.103,.523,.68,blue);
    box(4.23+s*1.01,.723,5.17,.103,.67,.092,blue);
    rod(4.23+s*1.18,1.254,5.441,.052,2.51,blue);
  }
  for(let i=0;i<4;i++){
    box(4.23,.527,4.58+i*.174,3.09,.072,.155,wood);
    if(i<3)box(4.23,.648+i*.185,5.114,3.09,.15,.076,wood);
  }
  shadow(4.23,0,4.86,4.87,1.674);
  box(4.23,1.941,5.414,2.698,1.306,.126,gold);
  panel(4.23,1.941,5.342,2.633,1.246,enamel(760,352,name),PI);
  // A cast bell on a timber fork and a knotted pull below the clapper.
  const bell=new T.Group();
  const bx=3.7,bz=-4.88;
  for(const s of [-1,1]){
    rod(bx+s*.272,.932,bz,.041,1.866,wood);
    rod(bx+s*.272,.138,bz,.079,.276,gold);
    rod(bx+s*.272,1.844,bz,.069,.187,gold);
  }
  box(bx,1.918,bz,.768,.075,.126,wood);
  box(bx,1.963,bz,.814,.025,.173,gold);
  shadow(bx,0,bz,1.27,.679);
  const profile=[[.007,0],[.065,-.073],[.111,-.1],[.144,-.17],[.151,-.293],
    [.188,-.392],[.22,-.428],[.206,-.451],[.173,-.4],[.03,-.272],[0,-.272]];
  mesh(bell,new T.LatheGeometry(profile.reverse().map(([x,y])=>new T.Vector2(x,y)),32),gold,0,0,0);
  rod(0,-.36,0,.186,.023,light,bell);
  rod(0,-.444,0,.217,.016,light,bell);
  rod(0,-.527,0,.015,.422,red,bell);
  mesh(bell,new T.TorusGeometry(.061,.013,7,24),gold,0,-.794,0);
  mesh(bell,new T.OctahedronGeometry(.056),light,0,-.555,0);
  scene.add(bell);
  for(const [y,r,h,tint] of [[.087,.417,.173,blue],[.336,.227,.385,blue],[.969,.346,1.205,red],
    [1.517,.364,.041,gold],[1.621,.389,.116,red]]){
    rod(7.68,y,2.28,r,h,tint);
  }
  box(7.68,1.361,1.949,.425,.088,.112,blue);
  box(7.68,1.414,1.935,.412,.035,.124,gold);
  panel(7.68,1.051,1.921,.439,.357,enamel(320,256,(c,w,h)=>{
    c.fillStyle=red;c.fillRect(0,0,w,h);
    letter(c,'〒',160,158,163,cream);
    letter(c,'星 空 郵 便',160,220,42,cream,'serif');
  }),PI);
  shadow(7.68,0,2.28,1.553,1.536);
  k.bake(10);scene.add(fixed);
  return (distance,t)=>{
    fixed.position.z=distance-trackLength;
    fixed.visible=bell.visible=fixed.position.z>-120;
    bell.position.set(bx,1.889,bz+fixed.position.z);
    const u=Math.min(1,Math.max(0,(t-arrival)*11));
    bell.rotation.x=.787*sin(u*PI*6)*(1-u);
  };
}
