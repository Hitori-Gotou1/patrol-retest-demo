// The weights describe visible contributions, not CSS opacity. Keep the bottom
// sheet solid, including when reversing into a sheet already in the stack.
export const duration = 150;
const clamp = u => Math.max(0, Math.min(1, u));
const smooth = u => u ** 3 * (6 * u ** 2 - 15 * u + 10);

export function restingFrame(index) {
  return { layers: [{ index, weight: 1, scale: 1 }], text: index, alpha: 1, x: 0 };
}

export function posterOpacities(layers) {
  let sum = 0;
  return layers.map(({ weight }) => weight / (sum += weight));
}

export function characterFrame(from, target, elapsed, direction, light = false) {
  if (elapsed >= duration) return restingFrame(target);
  const u = clamp(elapsed / 90);
  const s = clamp(smooth(u));
  const mix = clamp(.35 * s + .65 * smooth(s));
  const tail = (1 - clamp(elapsed / duration)) ** 3;
  const layers = from.layers.map(layer => ({
    ...layer,
    weight: layer.weight * (1 - mix) + (layer.index === target ? mix : 0),
    scale: layer.index === target ? 1 + (layer.scale - 1) * tail : layer.scale
  })).filter(layer => layer.weight > 0);
  if (!from.layers.some(layer => layer.index === target)) {
    layers.push({ index: target, weight: mix, scale: light ? 1 : 1 + .02 * tail });
  }

  // If the reader has already come back to this name, restore the ink directly.
  if (from.text === target) {
    return { layers, text: target, alpha: from.alpha + (1 - from.alpha) * u, x: from.x * tail };
  }
  const leaving = u < .5;
  const alpha = leaving ? from.alpha + (.35 - from.alpha) * u * 2 : .35 + .65 * (2 * u - 1);
  const x = leaving ? from.x + (-2 * direction - from.x) * u * 2
    : direction * 4 * (1 - clamp((elapsed - 45) / 105)) ** 3;
  return { layers, text: leaving ? from.text : target, alpha, x: light ? 0 : x };
}
