import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { motionPreference } from '../room/preferences.js';

// Read interrupted positions before cancelling. The framework owns the final
// layout and focus order, including when the result becomes empty.
export function useCardReflow(root, items, attribute, { fadeExits = false } = {}) {
  const motion = motionPreference();
  const effects = new Set();
  let revision = 0;

  function clear() {
    revision++;
    for (const effect of effects) effect.cancel();
    effects.clear();
    root.value?.querySelectorAll('[data-exit-copy]').forEach(node => node.remove());
  }
  function animate(node, frames, duration, done) {
    const effect = node.animate(frames, { duration, easing: 'cubic-bezier(.2,.75,.25,1)' });
    effects.add(effect);
    effect.onfinish = () => { effects.delete(effect); done?.(); };
  }
  function positions() {
    const results = new Map();
    for (const node of root.value.querySelectorAll(`[${attribute}]`)) {
      const rect = node.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0) results.set(node.getAttribute(attribute), { node, rect });
    }
    return results;
  }
  watch(items, async list => {
    if (!root.value || motion.matches || document.hidden) return;
    const before = positions();
    const ids = new Set(list.map(item => item.id));
    clear();
    const token = revision;
    if (fadeExits) {
      const bounds = root.value.getBoundingClientRect();
      before.forEach(({ node, rect }, id) => {
        if (ids.has(id)) return;
        const copy = node.cloneNode(true);
        copy.removeAttribute(attribute);
        copy.dataset.exitCopy = '';
        copy.inert = true;
        copy.setAttribute('aria-hidden', 'true');
        for (const el of copy.querySelectorAll('[id],a,button')) {
          el.removeAttribute('id');
          el.removeAttribute('href');
          el.removeAttribute('aria-labelledby');
          el.removeAttribute('aria-describedby');
          el.tabIndex = -1;
        }
        Object.assign(copy.style, { position: 'absolute', pointerEvents: 'none',
          top: rect.top - bounds.top + 'px', left: rect.left - bounds.left + 'px',
          width: rect.width + 'px', height: rect.height + 'px' });
        root.value.append(copy);
        animate(copy, [{ opacity: 1 }, { opacity: 0 }], 105, () => copy.remove());
      });
    }
    await nextTick();
    if (token !== revision || !root.value) return;
    positions().forEach(({ node, rect }, id) => {
      const old = before.get(id)?.rect;
      if (!old || Math.abs(old.top - rect.top) > innerHeight * .85) {
        animate(node, [{ opacity: .15 }, { opacity: 1 }], 125);
        return;
      }
      const dx = old.left - rect.left, dy = old.top - rect.top;
      if (dx || dy) animate(node, [
        { transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }
      ], 200);
    });
  });
  onMounted(() => {
    motion.addEventListener('change', clear);
    document.addEventListener('visibilitychange', clear);
    window.addEventListener('resize', clear);
  });
  onBeforeUnmount(() => {
    clear();
    motion.removeEventListener('change', clear);
    document.removeEventListener('visibilitychange', clear);
    window.removeEventListener('resize', clear);
  });
}
