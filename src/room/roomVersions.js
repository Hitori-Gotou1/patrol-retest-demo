import { roomProps } from '../data/playroom.js';
import { clamp, roomObjectBounds, roomSize } from './playroom.js';

const fields = { x: '横向位置', y: '纵向位置', size: '大小', rotation: '角度', layer: '物品层次', artTitle: '挂画名称', artwork: '挂画画面' };
const propName = item => roomProps.find(prop => prop.id === item.id).name;
const layerLabel = layer => layer === 'behind' ? '人物后' : '人物前';

function movement(field, before, after) {
  const directions = field === 'x' ? ['右', '左'] : ['下', '上'];
  return `向${directions[after > before ? 0 : 1]}移动 ${Number(Math.abs(after - before).toFixed(4))}`;
}

export function compareRoomVersions(first, second) {
  const { objects: before } = first;
  const { objects: after } = second;
  const byKey = new Map(after.map(item => [item.key, item]));
  const locations = [], other = [];
  if (first.light !== second.light) other.push({ path: 'light', before: first.light, after: second.light });
  for (const oldItem of before) {
    const newItem = byKey.get(oldItem.key);
    byKey.delete(oldItem.key);
    const name = propName(oldItem);
    if (!newItem || oldItem.id !== newItem.id) {
      other.push({ path: `objects.${oldItem.key}`, label: '物品', before: name, after: newItem ? propName(newItem) : undefined });
      continue;
    }
    for (const [field, label] of Object.entries(fields)) {
      const a = field === 'layer' ? layerLabel(oldItem.layer) : oldItem[field];
      const b = field === 'layer' ? layerLabel(newItem.layer) : newItem[field];
      if (a === b) continue;
      const change = { path: `objects.${oldItem.key}.${field}`, label: `${name} · ${label}`, before: a, after: b };
      if (field === 'artwork') Object.assign(change, { before: a ? '原挂画' : undefined, after: b ? '新挂画' : undefined });
      // The validator synthesizes index keys for old entries without a saved instance ID.
      if ((field === 'x' || field === 'y') && !/^item-\d+(?:-x)*$/.test(oldItem.key)) {
        locations.push({ ...change, movement: movement(field, a, b), objects: [oldItem, newItem] });
      } else {
        other.push(change);
      }
    }
  }
  for (const item of byKey.values()) {
    other.push({ path: `objects.${item.key}`, label: '物品', before: undefined, after: propName(item) });
  }
  if (before.length === after.length && before.every(item => after.some(otherItem => otherItem.key === item.key))
    && before.some((item, index) => item.key !== after[index].key)) {
    other.push({ path: 'objects.order', label: '物品叠放顺序',
      before: before.map(propName).join(' → '), after: after.map(propName).join(' → ') });
  }
  return [...locations, ...other].slice(0, 40);
}

function rotatedExtent(item) {
  const { width, height } = roomObjectBounds(item);
  const angle = item.rotation * Math.PI / 180;
  const sin = Math.abs(Math.sin(angle)), cos = Math.abs(Math.cos(angle));
  return { x: (width * cos + height * sin) * item.size / 2, y: (width * sin + height * cos) * item.size / 2 };
}

export function roomMarkerPositions([a, b]) {
  const aExtent = rotatedExtent(a), bExtent = rotatedExtent(b);
  const direction = a.x <= b.x ? 1 : -1;
  const aX = clamp(a.x - direction * aExtent.x, 38, roomSize.width - 38);
  const bX = clamp(b.x + direction * bExtent.x, 38, roomSize.width - 38);
  const aY = a.y - aExtent.y;
  const bY = b.y - bExtent.y;
  const close = Math.abs(aX - bX) < 76 && Math.abs(aY - bY) < 76;
  return [{ x: aX, y: aY }, { x: bX, y: close ? b.y + bExtent.y : bY }];
}
