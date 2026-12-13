import { roomProps } from '../data/playroom.js';

export function frameSize(item) {
  if (!item.artwork) return roomProps.find(prop => prop.id === item.id);
  if (item.frame === 'portrait') return { w:86, h:112 };
  if (item.frame === 'square') return { w:100, h:100 };
  return { w:128, h:96 };
}

// Project all four frame corners onto the room axes, including the outline.
function extent(item) {
  const {w,h} = frameSize(item);
  const angle = item.rotation * Math.PI / 180;
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  return { x:item.x, y:item.y, dx:(w*c+h*s)*item.size/2+3, dy:(h*c+w*s)*item.size/2+3 };
}

export function wallSlot(objects, frame, size) {
  const occupied = [
    {x:264,y:194,dx:130,dy:120}, // round window and curtains
    {x:510,y:408,dx:90,dy:109},
    ...objects.map(extent)
  ];
  const {dx,dy} = extent({artwork:true,frame,size,rotation:0});
  const first = Math.ceil(398+dx);
  for (const y of [200,150,110,245,75,285]) {
    if (y-dy < 30 || y+dy > 365) continue;
    for (const start of [first,Math.ceil(30+dx)]) {
      for (let x=start; x+dx<=930 && (start===first || x<first); x+=2) {
        if (occupied.every(p => Math.abs(p.x-x)>=p.dx+dx+4 || Math.abs(p.y-y)>=p.dy+dy+4)) return {x,y};
      }
    }
  }
  return null;
}

export function keepFrameInside(item) {
  if (!item.artwork) return;
  const {dx,dy} = extent(item);
  item.x = Math.max(Math.ceil(dx+18),Math.min(Math.floor(942-dx),item.x));
  item.y = Math.max(Math.ceil(dy+18),Math.min(Math.floor(602-dy),item.y));
}
