import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { gsap } from 'gsap';

/** 使用最远角的距离，而不是视口宽度，保证长手机页面和边缘点击也能完全覆盖。 */
export function revealGeometry(width, height, x, y) {
  const cx = Math.min(width, Math.max(0, x));
  const cy = Math.min(height, Math.max(0, y));
  return { x: cx, y: cy, radius: Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy)) + 6 };
}

export function useCharacterTransition({ members, scene, art, baseLayer, revealLayer, content, suspended = ref(false) }) {
  const selectedIndex = ref(0);
  const requestedIndex = ref(0);
  const member = computed(() => members[selectedIndex.value]);
  const busy = ref(false);
  let disposed = false, visible = false, generation = 0;
  let tween, idleTween, reactionTween, media, observer, resizeObserver;
  let geometry, normalizedOrigin = { x: .5, y: .85 };
  const revealProgress = { value: 0 };
  const portrait = ref(members[0].portrait);
  let frozen, overlay, preload, ready, revealed;
  const activeTab = () => scene.value?.querySelector(`#tab-${members[requestedIndex.value].id}`);
  function placeLine(animate = false) {
    const tab = activeTab(), line = scene.value?.querySelector('.cast-tab-line');
    if (!tab || !line) return;
    const top = tab.offsetTop + tab.offsetHeight - 3;
    const left = tab.offsetLeft, width = tab.offsetWidth;
    line.style.transition = animate && !media.matches && line.offsetTop === top
      ? 'transform 160ms cubic-bezier(.2,.75,.25,1), width 160ms cubic-bezier(.2,.75,.25,1)' : 'none';
    line.style.top = top + 'px';
    line.style.width = width + 'px';
    line.style.transform = `translateX(${left}px)`;
  }
  let parallaxX, parallaxY;
  let previousPrimary = '', previousInk = '';
  const $ = selector => content.value?.querySelector(selector);
  const $$ = selector => [...(content.value?.querySelectorAll(selector) || [])];
  const normalize = index => (index % members.length + members.length) % members.length;

  function synchronizeTheme() {
    if (!scene.value) return;
    baseLayer.value.style.backgroundColor = member.value.theme.primary;
    document.body.style.setProperty('--active-character-primary', member.value.theme.primary);
    document.body.style.setProperty('--active-character-ink', member.value.theme.ink);
  }
  function stopAmbient() {
    idleTween?.kill(); idleTween = null;
    reactionTween?.kill(); reactionTween = null;
    gsap.killTweensOf($('.cast-portrait-parallax'));
    parallaxX = null; parallaxY = null;
    if (content.value) gsap.set($$('.cast-portrait-float, .cast-portrait-parallax'), { x: 0, y: 0, rotation: 0 });
  }
  function startAmbient() {
    stopAmbient();
    if (disposed || !visible || document.hidden || media?.matches || busy.value || suspended.value) return;
    const floating = $('.cast-portrait-float');
    if (floating) idleTween = gsap.to(floating, { y: -member.value.motion.floatY, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    const parallax = $('.cast-portrait-parallax');
    if (parallax) {
      parallaxX = gsap.quickTo(parallax, 'x', { duration: .65, ease: 'power2.out' });
      parallaxY = gsap.quickTo(parallax, 'y', { duration: .65, ease: 'power2.out' });
    }
  }
  function clearLayers() {
    tween?.kill(); tween = null;
    frozen?.remove(); frozen = null;
    overlay?.remove(); overlay = null;
    revealLayer.value?.removeAttribute('style');
    revealProgress.value = 0;
  }
  function updateGeometry(bounds = art.value?.getBoundingClientRect()) {
    if (!bounds) return;
    geometry = revealGeometry(bounds.width, bounds.height, normalizedOrigin.x * bounds.width, normalizedOrigin.y * bounds.height);
    if (busy.value && !overlay) renderReveal();
  }
  function renderReveal() {
    if (!geometry || !revealLayer.value) return;
    const { x, y, radius } = geometry;
    // 动画帧只写 clip-path；布局测量集中到点击与 ResizeObserver，避免逐帧读写重排。
    revealLayer.value.style.clipPath = `circle(${(radius * revealProgress.value).toFixed(2)}px at ${x.toFixed(2)}px ${y.toFixed(2)}px)`;
  }
  function chooseOrigin(element) {
    const bounds = art.value.getBoundingClientRect();
    const anchor = element?.isConnected ? element.getBoundingClientRect() : null;
    normalizedOrigin = anchor ? {
      x: Math.min(1, Math.max(0, (anchor.left + anchor.width / 2 - bounds.left) / bounds.width)),
      y: Math.min(1, Math.max(0, (anchor.top + anchor.height / 2 - bounds.top) / bounds.height))
    } : { x: .5, y: .85 };
    updateGeometry(bounds);
  }
  function commit() {
    if (!busy.value || !ready || !revealed || disposed) return;
    selectedIndex.value = requestedIndex.value;
    portrait.value = ready;
    synchronizeTheme();
    clearLayers();
    busy.value = false;
    startAmbient();
  }

  function finishMotion() {
    stopAmbient();
    placeLine();
    if (!busy.value) return;
    clearLayers();
    revealed = true;
    commit();
  }

  function reveal(color, origin, token) {
    const layer = revealLayer.value;
    const complete = () => {
      if (token !== generation) return;
      revealed = true;
      commit();
    };
    // Freeze the visible circle before reusing its mask. Further interruptions
    // retarget a single translucent wash, leaving both lower surfaces intact.
    if (frozen) {
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'cast-background cast-handoff';
        overlay.setAttribute('aria-hidden', 'true');
        layer.after(overlay);
        gsap.set(overlay, { backgroundColor: color, opacity: 0 });
      }
      tween = gsap.to(overlay, { backgroundColor: color, opacity: 1, duration: .14, ease: 'power2.out', onComplete: complete });
      return;
    }
    if (layer.style.opacity === '1') {
      frozen = layer.cloneNode(false);
      frozen.className = 'cast-background cast-handoff';
      layer.before(frozen);
    }
    revealProgress.value = 0;
    chooseOrigin(origin);
    layer.style.backgroundColor = color;
    layer.style.opacity = '1';
    tween = gsap.to(revealProgress, { value: 1, duration: .22, ease: 'power2.out', onUpdate: renderReveal, onComplete: complete });
  }

  async function selectMember(index, { origin } = {}) {
    const target = normalize(index);
    if (disposed || target === requestedIndex.value) return;
    const token = ++generation;
    requestedIndex.value = target;
    busy.value = true;
    tween?.kill();
    preload?.removeAttribute('src');
    stopAmbient();
    placeLine(true);
    const incoming = members[target];
    ready = null;
    revealed = media.matches || !visible || document.hidden || suspended.value;
    if (revealed) clearLayers();
    else reveal(incoming.theme.primary, origin || activeTab(), token);

    const image = preload = new Image();
    image.src = import.meta.env.BASE_URL + incoming.portrait;
    let source = incoming.portrait;
    try { await image.decode(); }
    catch { source = incoming.thumbnail || incoming.portrait; }
    if (disposed || token !== generation) return;
    preload = null;
    ready = source;
    commit();
  }
  function react() {
    if (busy.value || media?.matches || !visible || suspended.value) return;
    reactionTween?.kill(); idleTween?.kill();
    const floating = $('.cast-portrait-float');
    reactionTween = gsap.fromTo(floating, { rotation: -1, y: 0 }, {
      rotation: 1, y: member.value.id === 'hitori' ? 3 : -3, duration: .1, repeat: 3, yoyo: true,
      onComplete: () => { reactionTween = null; startAmbient(); }
    });
  }
  function pointerMove(event) {
    if (busy.value || media?.matches || suspended.value || event.pointerType !== 'mouse' || !parallaxX) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    parallaxX((event.clientX - bounds.left - bounds.width / 2) / bounds.width * 9);
    parallaxY((event.clientY - bounds.top - bounds.height / 2) / bounds.height * 7);
  }
  function pointerLeave() { parallaxX?.(0); parallaxY?.(0); }
  function motionChanged() {
    if (media.matches) finishMotion();
    else startAmbient();
  }
  function visibilityChanged() {
    scene.value?.classList.toggle('cast-is-visible', visible && !document.hidden && !suspended.value);
    if (document.hidden) finishMotion();
    else startAmbient();
  }

  watch(suspended, paused => {
    scene.value?.classList.toggle('cast-is-visible', visible && !paused && !document.hidden);
    if (paused) finishMotion();
    else startAmbient();
  });

  onMounted(() => {
    previousPrimary = document.body.style.getPropertyValue('--active-character-primary');
    previousInk = document.body.style.getPropertyValue('--active-character-ink');
    media = createMotionQuery();
    media.addEventListener('change', motionChanged);
    document.addEventListener('visibilitychange', visibilityChanged);
    synchronizeTheme();
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scene.value?.classList.toggle('cast-is-visible', visible && !suspended.value && !document.hidden);
      if (visible) startAmbient();
      else finishMotion();
    }, { threshold: 0 });
    observer.observe(scene.value);
    resizeObserver = new ResizeObserver(() => { updateGeometry(); placeLine(); });
    scene.value.querySelectorAll('.cast-tabs, .cast-tabs > button').forEach(el => resizeObserver.observe(el));
    resizeObserver.observe(art.value);
  });
  onBeforeUnmount(() => {
    disposed = true; generation++;
    preload?.removeAttribute('src');
    clearLayers(); stopAmbient();
    observer?.disconnect(); resizeObserver?.disconnect();
    media?.removeEventListener('change', motionChanged);
    document.removeEventListener('visibilitychange', visibilityChanged);
    for (const [key, oldValue] of [['--active-character-primary', previousPrimary], ['--active-character-ink', previousInk]]) {
      if (oldValue) document.body.style.setProperty(key, oldValue); else document.body.style.removeProperty(key);
    }
  });
  return { portrait, selectedIndex, requestedIndex, member, busy, selectMember, react, pointerMove, pointerLeave };
}
