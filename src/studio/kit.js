import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { print, wash } from './prints.js';

// Most of the room is stationary. Bake local transforms once so that every
// knob and fret doesn't cost a draw call, including on low-power phones.
export function batch(root) {
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(geometry);
  });
  root.clear();
  batches.forEach((list, material) => {
    const geometry = mergeGeometries(list);
    root.add(new T.Mesh(geometry, material));
  });
}

export function createKit() {
  const fixed = new T.Group();
  const palette = new Map();
  const paint = ink => {
    if (typeof ink !== 'string') return ink;
    if (!palette.has(ink)) palette.set(ink, new T.MeshLambertMaterial({color:ink}));
    return palette.get(ink);
  };
  const lit = color => new T.MeshBasicMaterial({ color });
  function mesh(parent, geometry, color, x,y,z) {
    const obj = new T.Mesh(geometry, paint(color));
    parent.add(obj);
    obj.position.set(x,y,z);
    return obj;
  }
  function box(x,y,z,w,h,d,color,ry=0,parent=fixed) {
    const obj = mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
    obj.rotation.y = ry;
    return obj;
  }
  function rod(x,y,z,r,h,color,parent=fixed) {
    return mesh(parent,new T.CylinderGeometry(r,r,h,16),color,x,y,z);
  }
  function panel(x,y,z,w,h,mat,ry=0,rx=0,parent=fixed) {
    const obj=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);
    obj.rotation.set(rx,ry,0,'YXZ');
    return obj;
  }
  function cable(coords, thickness=.014, color=ink) {
    const line=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
    mesh(fixed,new T.TubeGeometry(line,coords.length*5,thickness,6,false),color,0,0,0);
  }
  const ink='#191629';
  const up=-Math.PI/2, turn=Math.PI/2;
  const aura = print(128,128,wash);
  const glow = (color,opacity) => new T.MeshBasicMaterial({
    color, map:aura, transparent:true, opacity, depthWrite:false, blending:T.AdditiveBlending
  });
  const contact=new T.MeshBasicMaterial({map:aura,transparent:true,color:0x03010b,opacity:.87,depthWrite:false});
  const shadow=(x,y,z,w,d)=>panel(x,y+.008,z,w,d,contact,0,up);
  return { fixed, paint, lit, mesh, box, rod, panel, cable, up, turn, glow, shadow };
}
