import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { print, wash } from './prints.js';

// Most of the room is stationary. Bake local transforms once so that every
// knob and fret doesn't cost a draw call, including on low-power phones.
export function batch(root, palette, cellSize=5) {
  root.updateMatrixWorld(true);
  const batches = new Map();
  const cells = new Map();
  const centre = new T.Vector3();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    // Several knobs share one source geometry. Transform a private copy and
    // keep the index so the GPU can reuse vertices along curves and edges.
    const geometry = new T.BufferGeometry().copy(mesh.geometry).applyMatrix4(mesh.matrixWorld);
    let material = mesh.material;
    if (palette?.has(material)) {
      // Only the kit's plain, immutable paint can be baked. Keep nearby
      // colours together, but let the frustum cull distant shop interiors.
      geometry.computeBoundingBox();
      geometry.boundingBox.getCenter(centre);
      const cell = Math.floor(centre.x / cellSize) + ',' + Math.floor(centre.z / cellSize);
      if (!cells.has(cell)) cells.set(cell, new T.MeshLambertMaterial({vertexColors:true}));
      const rgb = new Float32Array(geometry.attributes.position.count * 3);
      for (let i=0; i<rgb.length; i+=3) material.color.toArray(rgb,i);
      geometry.deleteAttribute('uv');
      geometry.setAttribute('color', new T.BufferAttribute(rgb,3));
      material = cells.get(cell);
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  });
  root.clear();
  batches.forEach((list, material) => {
    // mergeGeometries requires a uniform indexing scheme. Only triangle
    // soups sharing a batch with indexed geometry need sequential indices.
    if (list.some(g => g.index)) {
      for (const g of list) {
        if (!g.index) g.setIndex(Array.from({length:g.attributes.position.count}, (_,i)=>i));
      }
    }
    const geometry = list.length === 1 ? list[0] : mergeGeometries(list);
    root.add(new T.Mesh(geometry, material));
  });
}

export function createKit() {
  const fixed = new T.Group();
  const palette = new Map();
  const bake = cellSize => batch(fixed, new Set(palette.values()), cellSize);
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
  return { fixed, bake, paint, lit, mesh, box, rod, panel, cable, up, turn, glow, shadow };
}
