// Metres, Y up. The front of the stage faces +Z. Bounds are shared by
// navigation, the interaction volumes and the little floor plan.
export const tracks = [
  { id: 'guitar', label: '电吉他', role: '和弦', color: '#ff9fca' },
  { id: 'drums', label: '架子鼓', role: '节奏', color: '#ffda70' },
  { id: 'bass', label: '贝斯', role: '低音', color: '#89dbff' },
  { id: 'mic', label: '麦克风', role: '合成旋律', color: '#ff9485' }
];

export const items = {
  // x,z coordinates, footprint width and depth, height, rotation around Y
  drums: [0, -2.98, 2.08, 1.6, 1.54, 0],
  guitar: [-1.75, -1.74, .62, .54, 1.3, .23],
  bass: [1.8, -2.35, .64, .6, 1.36, -.26],
  mic: [.85, -1.57, .5, .52, 1.54, -.22],
  amp: [-2.61, -2.87, 1.12, .89, 1.32, .29],
  desk: [5, .54, 1.14, 2.48, 1.4, -Math.PI / 2],
  couch: [-5.03, .52, 1.16, 2.84, .96, Math.PI / 2],
  box: [-3.12, 1.53, .88, .8, .94, .12],
  door: [0, 4.42, 1.6, .18, 2.54, Math.PI],
  street: [-5.61, .45, .09, 3.22, 1.63, Math.PI/2],
  lights: [0, -4.18, 4.46, .14, 1.35, 0],
};
export const labels = {
  ...Object.fromEntries(tracks.map(t => [t.id, t.label])), amp: '音箱', lights: '舞台灯',
  desk: '调音台', couch: '休息沙发', box: '纸箱', street:'街窗', door: '出口'
};
export const presets = {
  start: ['全景', 0, 3.66, 0, -.055],
  guitar: ['吉他和音箱', -1.4, -.12, .29, -.32],
  drums: ['鼓组', 0, -.47, 0, -.21],
  bass: ['贝斯与麦克风', 1.29, .85, -.09, -.255],
  desk: ['调音台', 2.46, .54, -Math.PI / 2, -.26],
  couch: ['休息区', -1.5, 3.26, 1.04, -.212],
  door: ['后门', 0, .78, Math.PI, .015],
  street: ['街窗', -2.54, .46, Math.PI/2, .128],
  tapes: ['排练带', -2.64, 3.19, .28, -.47],
};
export const obstacles = [
  ...Object.values(items).map(([x, z, w, d]) => [x, z, w, d]),
  [-4.44,-2.8,1.12,1.26], [4.44,-2.8,1.12,1.26],
  [2.91,-3.4,1.16,1.15], [3.6,3.85,2.85,1.1], [-3.6,3.98,2.6,.98],
  [-3.46,0,1.02,1.49], [-2.64,-1.57,.86,.59], [2.64,-1.57,.86,.59]
];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const stageY = z => .16 * clamp((-1.06 - z) / .36, 0, 1);

export const stage = {
  items, presets, labels, obstacles, stageY,
  bounds: [-5.43, 5.43, -3.91, 4.12],
  seat: {x:-4.89,z:1.07,yaw:-.86,pitch:-.05},
  stand: [-4.12,1.09],
  anchors: {street:[-5.59,1.39,1.71],desk:[4.83,1.05,.54], lights:[1.73,2.96,-4.13], amp:[-2.87,1,-2.87], box:[-3.075,.55,1.87]},
  bottom: {lights:2.02,street:1.26},
  landmarks: {
    start:[2.3,2.7], guitar:[-3.59,-1.87], drums:[0,-3.04], bass:[3.38,-1.91],
    desk:[4.1,.66], couch:[-2.02,.15], street:[-4.91,.27], door:[0,2.18], tapes:[-2.9,2.03],
  },
  modes: ['霓虹合奏','琥珀暖场','午夜蓝调']
};

export function move(position, dx, dz, layout = stage) {
  const { obstacles, bounds:[minX,maxX,minZ,maxZ] } = layout;
  // Slide along equipment. Small substeps avoid clipping through a stand
  // even if the rendering thread stalls or two movement keys are held.
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .11));
  const blocked = (x, z) => obstacles.some(([cx, cz, w, d]) =>
    Math.abs(cx - x) < w / 2 + .22 && Math.abs(cz - z) < d / 2 + .22);
  for (let i = 0; i < count; i++) {
    const x = clamp(position.x + dx / count, minX, maxX);
    if (!blocked(x, position.z)) position.x = x;
    const z = clamp(position.z + dz / count, minZ, maxZ);
    if (!blocked(position.x, z)) position.z = z;
  }
}
