// The picture in ComicPanel extends 53 units on either side of its anchor.
// Leave room for each instrument as well as the outline of the selected actor.
const centers = [[], [300], [190,410], [132,300,468], [94,232,369,506]];
const radius = item => 53 * item.scale + 5;

export function seatComic(objects, newcomer, tidy = false) {
  const order = [...objects].sort((a,b) => a.x - b.x);
  if (newcomer) order.splice(order.length === 2 ? 1 : order.length, 0, newcomer);
  const target = centers[order.length];
  const fixed = order.filter(item => !tidy && !item.autoSeat);
  const free = order.filter(item => !fixed.includes(item));
  const seats = new Map();
  // Search around each preferred mark, preserving the order of movable actors.
  function place(i, left) {
    if (i === free.length) return true;
    const actor = free[i], r = radius(actor), ideal = target[order.indexOf(actor)];
    const right = 600 - r - free.slice(i+1).reduce((total, item) => total + 2 * radius(item), 0);
    const candidates = [ideal, Math.ceil(left+r), Math.floor(right)];
    for (const other of fixed) {
      const gap = r + radius(other);
      candidates.push(Math.floor(other.x - gap), Math.ceil(other.x + gap));
    }
    for (const x of candidates.sort((a,b) => Math.abs(a-ideal) - Math.abs(b-ideal))) {
      if (x < left+r || x > right || fixed.some(other => Math.abs(other.x-x) < r + radius(other))) continue;
      seats.set(actor.key, { x, y: Math.max(265, Math.round(130 * actor.scale + 110)) });
      if (place(i+1, x+r)) return true;
    }
    return false;
  }
  return place(0, 0) ? seats : null;
}
