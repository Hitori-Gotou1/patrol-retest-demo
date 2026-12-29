import * as T from 'three';
import { batch } from './kit.js';

const cream='#fff1d7',milk='#fff9f3',pink='#ff7991',berry='#c83a64',ink='#301d36';
const sky='#57c3df',lemon='#ffcf49',coral='#fc6548',mint='#51d9ba',sea='#24759b';
const arc=Math.PI*2;

// Slightly raised seams, soft rims, and tiny variations in the pile. Grain is
// anchored to the toy so it doesn't slide over the surface as the stand turns.
function felt(shader){
  shader.vertexShader='varying vec3 stitch;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n stitch=position;');
  shader.fragmentShader='varying vec3 stitch;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 samplePoint = fract(floor(stitch * 2.1) * vec3(.107,.103,.117));
    samplePoint += dot(samplePoint, samplePoint.yzx + 33.3);
    float pile = fract((samplePoint.x + samplePoint.y)*samplePoint.z);
    float rim = 1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight += vec3(.12,.078,.10)*rim*rim + diffuseColor.rgb*.104;
    outgoingLight *= 1.+(pile-.5)*.29*(1.-smoothstep(.4,2.,length(fwidth(stitch))));
    #include <opaque_fragment>`);
}

// Each plush becomes one shared mesh, including its accessories and applique.
export function sewToy(i){
  const root=new T.Group(),paint=new Map();
  function part(g,m,x,y,z){
    if(!paint.has(m))paint.set(m,new T.MeshLambertMaterial({color:m}));
    const obj=new T.Mesh(g,paint.get(m));
    obj.position.set(x,y,z);root.add(obj);
    return obj;
  }
  function oval(m,x,y,z,a,b=a,c=a,n=14){
    const obj=part(new T.SphereGeometry(1,n,Math.max(6,n*.65|0)),m,x,y,z);
    obj.scale.set(a,b,c);
    return obj;
  }
  function line(m,r,...pts){
    const spline=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
    part(new T.TubeGeometry(spline,pts.length*3,r,6,false),m,0,0,0);
  }
  function star(x,y,z,r,m=lemon){
    const shape=new T.Shape();
    for(let k=0;k<10;k++){
      const a=arc*k/10+.12,d=r*(k%2?.54:1);
      shape[k?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a));
    }
    shape.closePath();
    return part(new T.ExtrudeGeometry(shape,{depth:3,bevelEnabled:true,bevelSize:r*.10,bevelThickness:1.6,bevelSegments:2}),m,x,y,z);
  }
  function eye(x,y,z,r=7){
    oval(ink,x,y,z,r,r*1.22,r*.73);
    oval(milk,x-r*.29,y+r*.42,z+r*.58,r*.31,r*.35,r*.2,8);
    oval('#b17484',x+1,y-r*.65,z+r*.56,r*.29,r*.19,r*.14,8);
  }
  function cap(x,y,z,r,s,m){
    const o=part(new T.ConeGeometry(r,63,12),m,x,y,z);
    o.rotation.z=s*-.32;
    o.scale.z=.69;
    return o;
  }
  function seam(y,x,z,r){
    for(let j=0;j<11;j++){
      const v=(j-5)*.136;
      oval('#fff2d4',x+r*Math.sin(v),y+r*Math.cos(v),z,2.8,1,1,6).rotation.z=-v;
    }
  }
  function paws(m,pad){
    oval(m,0,55,0,56,55,45,22);
    oval(cream,0,48,14,39,41,37,18);
    for(const s of [-1,1]){
      oval(m,44*s,23,31,24,24,32,18);
      oval(cream,44*s,23,57,18,17,9);
      oval(pad,44*s,20,66,8,6,1.5);
      for(const n of [-1,0,1])oval(pad,44*s+8*n,29-Math.abs(n)*3,65,2.8,3.3,1.55,8);
      oval(m,53*s,64,27,15,27,18).rotation.z=-.36*s;
    }
  }
  function bow(x,y,z,m){
    for(const s of [-1,1])oval(m,x+12*s,y,z,15,11,7).rotation.z=.22*s;
    oval(lemon,x,y,z+5,7);
  }
  const fur=['#ffce47','#ffacc4','#75d69e','#68bdf2','#393349','#fa7938'][i];
  if(i===0){
    // A tiny parade drum, felt mallets and a sailor cap.
    oval(fur,0,80,-10,83,77,68,26);
    oval(fur,0,125,1,86,66,64,28);
    for(const s of [-1,1]){
      oval('#ff8334',s*41,14,28,29,14,37);
      oval(fur,s*76,75,22,24,37,20).rotation.z=-s*.63;
      eye(s*34,132,59,7.6);
      oval(pink,s*53,113,52,12,6,4).rotation.y=s*.54;
      line(ink,3,[s*77,69,41],[s*52,77,77],[s*26,82,100]);
      oval(cream,s*25,82,100,8);
    }
    oval('#df5037',0,111,65,17,8,13);
    oval('#ff9133',0,117,68,20,8,13);
    oval(sea,-13,181,-2,46,14,38).rotation.z=.12;
    oval(cream,-14,190,-2,49,13,42).rotation.z=.12;
    star(-15,185,39,9);
    for(const [y,r,h,m] of [[43,42,43,berry],[21,45,6,lemon],[65,45,6,lemon],[69,41,3,cream]]){
      part(new T.CylinderGeometry(r,r,h,22),m,0,y,76);
    }
    for(let k=-3;k<3;k++){
      const point=j=>[43*Math.sin(j*.49),j%2?62:25,76+43*Math.cos(j*.49)];
      line(cream,2,point(k),point(k+1));
    }
    oval(cream,0,62,-64,30,21,37);
  }else if(i===3){
    // A curled tail, a star sewn on the side, and a spout made of felt.
    oval(fur,0,79,2,97,76,82,30);
    oval(cream,0,48,9,88,48,75,28);
    oval(fur,22,64,-63,52,42,49).rotation.y=-.57;
    for(const s of [-1,1]){
      eye(s*41,83,76,8);
      oval(pink,57*s,70,67,14,7,3).rotation.y=s*.52;
      oval('#3678c7',s*87,46,-5,38,13,23).rotation.z=-s*.46;
      oval(fur,60+s*25,105,-88,34,16,18).rotation.z=s*.56;
      line(sky,5,[0,150,0],[s*6,177,0],[s*19,177,0]);
      oval(sky,s*22,175,0,7,8,6);
      star(s*77,115,32,10).rotation.y=s*1.07;
    }
    line(ink,2.3,[-12,79,84],[0,74,85],[12,79,84]);
    seam(80,0,30,69);
    star(-29,135,44,15);
  }else{
    paws(fur,i===4?'#c77b95':pink);
    if(i===2){
      // Raised frog eyes and a striped muffler with a fringed end.
      for(const s of [-1,1]){
        oval(fur,s*50,167,1,34,38,37,20);
        oval(cream,s*50,171,19,27,29,27,20);
        eye(s*50,175,44,11);
      }
      oval(fur,0,122,0,93,54,68,30);
      oval(cream,0,106,17,76,39,54,24);
      line(ink,2,[-26,126,67],[-12,120,70],[12,120,70],[26,126,67]);
      for(const s of [-1,1])oval(pink,s*56,120,53,12,6,3).rotation.y=s*.47;
      oval(sea,0,80,0,67,14,57,20);
      oval(sky,0,86,0,65,9,57,20);
      oval(sea,26,62,52,14,32,7).rotation.z=.33;
      line(lemon,3,[21,52,58],[43,61,57]);
      oval(fur,0,35,-42,21,16,14);
    }else{
      const rabbit=i===1,cat=i===4;
      if(rabbit){
        for(const s of [-1,1]){
          oval(fur,43*s,175,0,23,53,21,20).rotation.z=-s*.28;
          oval('#fb7099',45*s,183,11,15,40,12,18).rotation.z=-s*.28;
        }
        oval(cream,0,32,-48,27);
        bow(0,71,50,berry);
      }else{
        for(const s of [-1,1]){
          cap(59*s,176,0,33,s,fur);
          cap(59*s,172,10,23,s,cat?pink:ink).scale.y=.74;
        }
        line(fur,cat?11:23,[0,40,-31],[50,29,-64],[76,51,-48],[80,80,-33]);
        oval(cat?fur:cream,80,80,-33,cat?12:19,cat?13:26,cat?12:19);
      }
      oval(fur,0,128,3,88,66,69,32);
      if(!cat){
        for(const s of [-1,1])oval(cream,s*(rabbit?14:25),109,42,rabbit?30:49,28,31,20).rotation.z=s*.19;
      }
      for(const s of [-1,1]){
        if(cat)oval('#ffcf64',s*34,131,64,12.5,14,5);
        eye(34*s,131,cat?68:65,cat?8.5:7.5);
        oval(pink,s*52,113,cat?56:61,12,6,4).rotation.y=s*.48;
        line(cat?cream:ink,1.65,[0,114,74],[s*7,108,75],[s*14,112,75]);
        if(cat)for(let k=0;k<2;k++)line(cream,1.1,[s*58,120-7*k,55],[s*78,122-13*k,43]);
      }
      oval(cat?pink:ink,0,117,75,6,4,4);
      if(cat){
        const rim='#1b213a';
        const arch=Array.from({length:17},(_,j)=>[96*Math.cos(j*Math.PI/16),128+74*Math.sin(j*Math.PI/16),-7]);
        line(rim,10,...arch);
        line(lemon,4,...arch.map(([x,y,z])=>[x,y,z+9]));
        for(const s of [-1,1]){
          oval(rim,s*87,129,0,17,39,36,20);
          oval(lemon,s*98,129,0,16,35,34,20);
          oval(berry,s*110,129,0,7,25,25,18);
          star(s*116,129,0,14,cream).rotation.y=s*1.57;
        }
        oval(coral,0,76,0,59,10,48);
        oval(lemon,0,70,52,11);
        line(ink,1.3,[-6,67,61],[0,67,63],[6,67,61]);
      }else if(rabbit){
        star(-53,167,43,17);star(-28,179,40,9,cream);
        seam(130,0,37,55);
      }else{
        oval(cream,0,133,53,13,45,19,16);
        oval(mint,0,78,0,61,12,57);
        bow(0,73,57,sea);
      }
    }
  }
  batch(root,new Set(paint.values()),Infinity);
  const mesh=root.children[0];
  mesh.material.onBeforeCompile=felt;
  return mesh;
}
