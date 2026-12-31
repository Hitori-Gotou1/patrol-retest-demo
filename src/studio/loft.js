import * as T from 'three';
const tau=Math.PI*2;

// Each section is [along, centre, height, width, lift]. The trunk runs
// along X. For the flippers and flukes the same sections run across Z.
export function loft(sections,across=0,n=40,density=4){
  const verts=[],uv=[],index=[];
  const steps=sections.length*density;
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
