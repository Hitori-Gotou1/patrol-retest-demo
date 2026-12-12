import { computed, onBeforeUnmount, ref, watch } from 'vue';

export function useGallerySwipe({ selectedImage, previewImages, stepImage, reducedMotion, pageVisible, dialogOpen, motion }) {
  const track = ref(null);
  const hint = ref('');
  const neighbors = computed(() => {
    const pool = previewImages.value;
    if (!selectedImage.value || pool.length < 2) return [];
    const index = pool.findIndex(item => item.id === selectedImage.value.id);
    return [-1, 1].map(side => ({ side, item: pool[(index + side + pool.length) % pool.length] }));
  });
  let frame, animation, offset = 0, pending;
  const translate = x => `translate3d(${x}px,0,0)`;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    animation?.cancel();
    animation = null;
    hint.value = '';
    track.value?.style.removeProperty('transform');
    offset = 0;
    pending = null;
  }
  function grab() {
    if (!animation) return 0;
    const current = new DOMMatrix(getComputedStyle(track.value).transform).m41;
    stop();
    track.value.style.transform = translate(current);
    return current;
  }
  function move(x) {
    offset = x;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (reducedMotion.value) hint.value = offset < 0 ? '← 下一张' : offset > 0 ? '上一张 →' : '';
      else if (track.value) track.value.style.transform = translate(offset);
    });
  }
  function settle(from, duration) {
    stop();
    if (!from || !track.value || reducedMotion.value || !pageVisible.value) return;
    animation = track.value.animate([{ transform: translate(from) }, { transform: translate(0) }],
      { duration, easing: 'cubic-bezier(.2,.75,.25,1)' });
    animation.onfinish = event => { if (event.target === animation) animation = null; };
  }
  function release(dx, dy, origin) {
    const width = origin.width + 12;
    const from = Math.max(-width, Math.min(width, origin.start + dx));
    if (Math.abs(dx) <= 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return settle(from, 140);
    const step = dx < 0 ? 1 : -1;
    const target = neighbors.value.find(n => n.side === step);
    if (!target) return stop();
    // At the route commit the incoming slot becomes the center. Rebase by
    // exactly one pitch so the first frame is still at the release position.
    const request = pending = { id: target.item.id, from: from + step * width, width };
    stepImage(step, true)?.then(() => {
      if (pending === request && selectedImage.value?.id !== request.id) settle(from, 140);
    });
  }
  watch(() => selectedImage.value?.id, id => {
    if (!pending || pending.id !== id) return stop();
    const { from, width } = pending;
    settle(from, Math.min(190, 100 + 90 * Math.abs(from) / width));
  }, { flush: 'sync' });
  watch([reducedMotion, pageVisible, dialogOpen], stop, { flush: 'sync' });
  onBeforeUnmount(stop);
  return { track, neighbors, hint, grab, move, release, stop, interrupt: motion.interrupt,
    cancel: () => settle(offset, 140) };
}
