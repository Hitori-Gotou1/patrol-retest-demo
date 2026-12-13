import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { clampImagePan, fittedImageSize } from '../services/galleryZoom.js';
import { useGallerySwipe } from './useGallerySwipe.js';

export function useGalleryZoom(options) {
  const { selectedImage, dialogOpen, surface, section, pageVisible } = options;
  const swipe = useGallerySwipe(options);
  const scale = ref(1);
  const x = ref(0);
  const y = ref(0);
  const size = ref({ width: 0, height: 0 });
  const available = ref({ width: 0, height: 0 });
  const natural = ref({ width: 0, height: 0 });
  const dragging = ref(false);
  const atOriginalSize = ref(false);
  const pointers = new Map();
  const vectorViewBox = computed(() => selectedImage.value?.vectorViewBox);
  const originalSize = computed(() => vectorViewBox.value || natural.value);
  const imageRatio = computed(() => originalSize.value.width / originalSize.value.height || 1.5);
  const oneToOneScale = computed(() => size.value.width ? originalSize.value.width / size.value.width : 1);
  const minScale = computed(() => Math.min(1, oneToOneScale.value));
  const maxScale = computed(() => Math.max(4, oneToOneScale.value));
  const zoomed = computed(() => scale.value > 1.01);
  const fitted = computed(() => scale.value === 1 && !atOriginalSize.value);
  const zoomLabel = computed(() => `${Math.round(scale.value * 100)}%`);
  const imageTransform = computed(() => ({ width: `${size.value.width}px`, height: `${size.value.height}px`, transform: `translate(${x.value}px, ${y.value}px) scale(${scale.value})` }));
  const viewport = computed(() => {
    const w = size.value.width * scale.value, h = size.value.height * scale.value;
    if (!w || !h) return null;
    const width = Math.min(1, available.value.width / w);
    const height = Math.min(1, available.value.height / h);
    return {
      left: ((1 - width) / 2 - x.value / w) * 100 + '%',
      top: ((1 - height) / 2 - y.value / h) * 100 + '%',
      width: width * 100 + '%', height: height * 100 + '%'
    };
  });
  let observer;
  let pinch;
  let lastTap;
  let pointerOrigin;
  let lastTouchZoom = 0;

  function clamp() {
    const result = clampImagePan({ x: x.value, y: y.value, scale: scale.value, ...size.value, availableWidth: available.value.width, availableHeight: available.value.height });
    x.value = result.x; y.value = result.y;
  }
  function measure() {
    if (!surface.value) return;
    const bounds = surface.value.getBoundingClientRect();
    available.value = { width: bounds.width, height: bounds.height };
    const { width, height } = originalSize.value;
    size.value = fittedImageSize(width, height, available.value.width, available.value.height, { allowUpscale: !!vectorViewBox.value });
    scale.value = atOriginalSize.value ? oneToOneScale.value : Math.max(minScale.value, Math.min(maxScale.value, scale.value));
    clamp();
  }
  function reset() { atOriginalSize.value = false; scale.value = 1; x.value = 0; y.value = 0; dragging.value = false; pointers.clear(); pinch = null; pointerOrigin = null; lastTap = null; }
  function imageLoaded(event) {
    if (!event.target.isConnected || !selectedImage.value) return;
    // Keep the slot fitted to the artwork while its smaller preview is shown.
    const { width, height } = selectedImage.value;
    const preview = event.target.dataset.state !== 'ready' && width && height;
    natural.value = preview ? { width, height } : { width: event.target.naturalWidth, height: event.target.naturalHeight };
    measure();
  }
  function setZoom(next, clientX, clientY) {
    atOriginalSize.value = false;
    const previous = scale.value;
    const value = Math.max(minScale.value, Math.min(maxScale.value, next));
    if (clientX != null && surface.value) {
      const bounds = surface.value.getBoundingClientRect();
      const anchorX = clientX - bounds.left - bounds.width / 2;
      const anchorY = clientY - bounds.top - bounds.height / 2;
      x.value = anchorX - (anchorX - x.value) * value / previous;
      y.value = anchorY - (anchorY - y.value) * value / previous;
    }
    scale.value = value;
    clamp();
  }
  function fit() { swipe.stop(); reset(); measure(); }
  function oneToOne() { setZoom(oneToOneScale.value); atOriginalSize.value = true; }
  function toggle(event) { zoomed.value ? fit() : setZoom(Math.max(2, Math.min(3, maxScale.value)), event?.clientX, event?.clientY); }
  function doubleClick(event) { if (Date.now() - lastTouchZoom < 500 || event.sourceCapabilities?.firesTouchEvents) return; toggle(event); }
  function distance() { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }
  function pointerDown(event) {
    if (pointers.size >= 2 || (event.button != null && event.button !== 0)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      const candidate = fitted.value && swipe.neighbors.value.length > 0;
      const start = candidate ? swipe.grab() : 0;
      pointerOrigin = { candidate, start, width: available.value.width, x: event.clientX, y: event.clientY, panX: x.value, panY: y.value, time: Date.now(), moved: false, pointerType: event.pointerType };
    }
    if (pointers.size === 2) {
      swipe.stop();
      lastTap = pointerOrigin = null;
      const [a,b] = [...pointers.values()];
      const bounds = surface.value.getBoundingClientRect();
      // Anchor the point in image space once, even when both fingers move together.
      pinch = {
        distance: Math.max(1, distance()), scale: scale.value,
        cx: bounds.left + bounds.width / 2, cy: bounds.top + bounds.height / 2,
        x: (a.x + b.x) / 2 - x.value, y: (a.y + b.y) / 2 - y.value
      };
    }
    if (pinch || zoomed.value || pointerOrigin?.candidate) { try { surface.value?.setPointerCapture?.(event.pointerId); } catch { /* A detached or cancelled pointer can no longer be captured. */ } }
  }
  function pointerMove(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2 && pinch) {
      if (event.cancelable) event.preventDefault();
      const [a, b] = [...pointers.values()];
      atOriginalSize.value = false;
      scale.value = Math.max(minScale.value, Math.min(maxScale.value, pinch.scale * distance() / pinch.distance));
      const ratio = scale.value / pinch.scale;
      x.value = (a.x + b.x) / 2 - pinch.cx - (pinch.x - pinch.cx) * ratio;
      y.value = (a.y + b.y) / 2 - pinch.cy - (pinch.y - pinch.cy) * ratio;
      clamp();
      return;
    }
    if (pointers.size !== 1 || !pointerOrigin) return;
    const dx = event.clientX - pointerOrigin.x;
    const dy = event.clientY - pointerOrigin.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) pointerOrigin.moved = true;
    if (pointerOrigin.candidate && pointerOrigin.moved && !zoomed.value) {
      if (!pointerOrigin.axis) {
        pointerOrigin.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (pointerOrigin.axis === 'x') swipe.interrupt();
      }
      if (pointerOrigin.axis === 'x') swipe.move(pointerOrigin.start + dx);
      return;
    }
    if (!zoomed.value) return;
    if (event.cancelable) event.preventDefault();
    dragging.value = true;
    x.value = pointerOrigin.panX + dx; y.value = pointerOrigin.panY + dy;
    clamp();
    // Drop overshoot at the edge so a reversal responds on the first pixel.
    Object.assign(pointerOrigin, { x: event.clientX, y: event.clientY, panX: x.value, panY: y.value, moved: true });
  }
  function pointerUp(event) {
    if (!pointers.delete(event.pointerId)) return;
    dragging.value = false;
    if (pinch && pointers.size === 1) {
      const [point] = pointers.values();
      pointerOrigin = { ...point, panX: x.value, panY: y.value, moved: true, candidate: false };
      pinch = null;
      lastTouchZoom = Date.now();
      return;
    }
    if (!pointerOrigin) return;
    const origin = pointerOrigin;
    pointerOrigin = null; pinch = null;
    const dx = event.clientX - origin.x; const dy = event.clientY - origin.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) origin.moved = true;
    if (origin.pointerType !== 'mouse' && !origin.moved && Date.now() - origin.time < 400) {
      if (lastTap && Date.now() - lastTap.time < 320 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30) { toggle(event); lastTouchZoom = Date.now(); lastTap = null; }
      else lastTap = { time: Date.now(), x: event.clientX, y: event.clientY };
    }
    if (origin.moved) lastTap = null;
    if (origin.candidate && !zoomed.value && origin.axis !== 'y' && (origin.moved || origin.start)) swipe.release(dx, dy, origin);
    else if (origin.start) swipe.cancel();
  }
  function pointerCancel(event) {
    if (!pointers.has(event.pointerId)) return;
    if (pointerOrigin?.candidate) swipe.cancel();
    pointers.clear();
    dragging.value = false;
    pointerOrigin = pinch = lastTap = null;
  }
  watch(pageVisible, visible => {
    if (!visible) {
      pointers.clear();
      pointerOrigin = pinch = lastTap = null;
      dragging.value = false;
    }
  });
  function panKeyboard(event) {
    if (!zoomed.value || !event.shiftKey || !event.key.startsWith('Arrow')) return false;
    event.preventDefault();
    if (event.key === 'ArrowLeft') x.value += 45;
    if (event.key === 'ArrowRight') x.value -= 45;
    if (event.key === 'ArrowUp') y.value += 45;
    if (event.key === 'ArrowDown') y.value -= 45;
    clamp(); return true;
  }
  watch(() => selectedImage.value?.id, () => {
    reset();
    const item = selectedImage.value;
    const thumbnail = item && section?.value?.querySelector(`[data-photo-id="${CSS.escape(item.id)}"] img`);
    // Unknown metadata must still produce a useful first frame while decoding.
    natural.value = { width: item?.width || thumbnail?.naturalWidth || 1200, height: item?.height || thumbnail?.naturalHeight || 800 };
    nextTick(measure);
  }, { flush: 'sync' });
  watch([dialogOpen, surface], async () => {
    observer?.disconnect();
    if (!dialogOpen.value) { reset(); return; }
    await nextTick(); measure();
    if (surface.value) { observer = new ResizeObserver(measure); observer.observe(surface.value); }
  }, { flush: 'post' });
  onBeforeUnmount(() => observer?.disconnect());
  return { swipe, viewport, scale, minScale, maxScale, zoomed, fitted, imageRatio, zoomLabel, imageTransform, dragging, imageLoaded, reset, fit, oneToOne, setZoom, toggle, doubleClick, pointerDown, pointerMove, pointerUp, pointerCancel, panKeyboard };
}
