import {motionPreference as createMotionQuery} from '../room/preferences.js';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { gsap } from 'gsap';

import { reserveCharacterRows } from './characterLayout.js';
import { characterFrame, duration, posterOpacities, restingFrame } from './characterFrame.js';

export function useCharacterTransition({ members, scene, content, suspended = ref(false) }) {
  const selectedIndex = ref(0);
  const requestedIndex = ref(0);
  const member = computed(() => members[selectedIndex.value]);
  const announced = ref(members[0]);
  const busy = ref(false), pending = ref(false), boxed = ref(false);
  const failures = ref(members.map(() => false));
  const normalize = index => (index + members.length) % members.length;
  const $ = selector => content.value?.querySelector(selector);
  const $$ = selector => [...(content.value?.querySelectorAll(selector) || [])];
  const activeFigure = () => $('.cast-background-base .cast-figure');
  let disposed = false, visible = false, generation = 0;
  let idleTween, reactionTween, parallaxX, parallaxY, media, observer, nearby, resizeObserver;
  let previousPrimary = '', previousInk = '';
  let posters, copy, animation, idle;
  let frame = restingFrame(0);
  const loads = new Map();
  const ready = new Set(); // Ready means either a decoded pair or its explicit error state.

  const activeTab = () => scene.value?.querySelector(`#tab-${members[requestedIndex.value].id}`);
  function placeLine(animate = false) {
    const tab = activeTab(), line = scene.value?.querySelector('.cast-tab-line');
    if (!tab || !line) return;
    const top = tab.offsetTop + tab.offsetHeight - 3;
    const left = tab.offsetLeft, width = tab.offsetWidth;
    line.style.transition = animate && !media.matches && line.offsetTop === top
      ? 'transform 150ms cubic-bezier(.2,.75,.25,1), width 150ms cubic-bezier(.2,.75,.25,1)' : 'none';
    line.style.top = top + 'px';
    line.style.width = width + 'px';
    line.style.transform = `translateX(${left}px)`;
  }
  function synchronizeTheme() {
    if (!scene.value) return;
    document.body.style.setProperty('--active-character-primary', member.value.theme.primary);
    document.body.style.setProperty('--active-character-ink', member.value.theme.ink);
  }
  function stopAmbient(reset = true) {
    idleTween?.kill(); idleTween = null;
    reactionTween?.kill(); reactionTween = null;
    gsap.killTweensOf($$('.cast-portrait-parallax'));
    parallaxX = null; parallaxY = null;
    if (reset && content.value) gsap.set($$('.cast-portrait-float, .cast-portrait-parallax'), { clearProps: 'transform' });
  }
  function startAmbient() {
    stopAmbient(false);
    if (disposed || !visible || document.hidden || media?.matches || busy.value || suspended.value) return;
    const floating = posters[selectedIndex.value].querySelector('.cast-portrait-float');
    if (floating) idleTween = gsap.to(floating, { y: -member.value.motion.floatY, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    const parallax = posters[selectedIndex.value].querySelector('.cast-portrait-parallax');
    if (parallax) {
      parallaxX = gsap.quickTo(parallax, 'x', { duration: .65, ease: 'power2.out' });
      parallaxY = gsap.quickTo(parallax, 'y', { duration: .65, ease: 'power2.out' });
      pointerLeave();
    }
  }

  // Share both in-flight and completed decodes. These are the actual poster
  // nodes, never detached stand-ins or the thumbnails from the tab strip.
  function prepare(index) {
    if (loads.has(index)) return loads.get(index);
    const person = members[index];
    const images = [
      ['.cast-main', person.portrait],
      ['.cast-companion img', person.thumbnail]
    ];
    const task = Promise.all(images.map(async ([selector, path]) => {
      const image = posters[index].querySelector(selector);
      const src = import.meta.env.BASE_URL + path;
      if (image.getAttribute('src') !== src || !image.naturalWidth) image.src = src;
      await image.decode();
    })).then(() => true, () => false).then(ok => {
      if (disposed) return;
      ready.add(index);
      failures.value[index] = !ok;
      return ok;
    });
    loads.set(index, task);
    return task;
  }

  function warm() {
    nearby.disconnect();
    const index = requestedIndex.value;
    for (const i of [index, normalize(index + 1), normalize(index - 1)]) prepare(i);
    const rest = members.map((_, i) => i).filter(i => !loads.has(i));
    function batch() {
      if (!rest.length || disposed) return;
      const run = () => { prepare(rest.shift()); batch(); };
      idle = window.requestIdleCallback ? requestIdleCallback(run, { timeout: 900 }) : setTimeout(run, 100);
    }
    batch();
  }

  function paint(next) {
    const opacity = posterOpacities(next.layers);
    for (const { index } of frame.layers) {
      if (!next.layers.some(layer => layer.index === index)) {
        const poster = posters[index];
        for (const key of ['display', 'transform', 'opacity', 'z-index']) poster.style.removeProperty(key);
        gsap.set(poster.querySelectorAll('.cast-portrait-float, .cast-portrait-parallax'), { clearProps: 'transform' });
      }
    }
    next.layers.forEach(({ index, scale }, i) => {
      const style = posters[index].style;
      style.display = 'block';
      style.zIndex = i;
      style.opacity = opacity[i];
      style.transform = scale === 1 ? '' : `scale(${scale})`;
    });
    for (const node of copy) {
      node.style.opacity = next.alpha === 1 ? '' : next.alpha;
      node.style.transform = next.x ? `translateX(${next.x}px)` : '';
    }
    if (next.text !== selectedIndex.value) {
      selectedIndex.value = next.text;
      synchronizeTheme();
    }
    frame = next;
  }

  const instant = () => media.matches || !visible || document.hidden || suspended.value;
  function settle(index) {
    cancelAnimationFrame(animation);
    paint(restingFrame(index));
    if (!pending.value) {
      boxed.value = false;
      busy.value = false;
      announced.value = members[index];
      startAmbient();
    }
  }

  function transition(target, direction, token) {
    const from = frame;
    const atRest = from.layers.length === 1 && from.text === target &&
      from.alpha === 1 && !from.x && from.layers[0].scale === 1;
    if (instant() || atRest) {
      settle(target);
      return;
    }
    const light = navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2;
    const start = performance.now();
    function tick() {
      if (disposed || token !== generation) return;
      const elapsed = performance.now() - start;
      if (elapsed >= duration) return settle(target);
      paint(characterFrame(from, target, elapsed, direction, light));
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  async function selectMember(index, direction, retrying = false) {
    const target = normalize(index);
    if (disposed || (!retrying && target === requestedIndex.value)) return;
    const token = ++generation;
    cancelAnimationFrame(animation);
    requestedIndex.value = target;
    busy.value = true;
    if (['hiding', 'boxed', 'returning'].includes($('.character-easter-egg')?.dataset.state)) boxed.value = true;
    stopAmbient(false);
    placeLine(true);

    pending.value = !ready.has(target);
    if (pending.value) {
      // Restore the currently readable member if interrupted by a slow image.
      // If decoding wins the race, resume directly from that very frame.
      transition(frame.text, 0, token);
      await prepare(target);
      if (disposed || token !== generation) return;
      cancelAnimationFrame(animation);
      pending.value = false;
    }
    transition(target, direction, token);
  }

  function retry() {
    const index = selectedIndex.value;
    if (busy.value || !failures.value[index]) return;
    loads.delete(index);
    ready.delete(index);
    selectMember(index, 0, true);
  }

  function react() {
    if (busy.value || media?.matches || !visible || suspended.value) return;
    reactionTween?.kill(); idleTween?.kill();
    const floating = posters[selectedIndex.value].querySelector('.cast-portrait-float');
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
  function syncVisibility() {
    scene.value?.classList.toggle('cast-is-visible', visible && !document.hidden && !suspended.value);
    if (instant()) {
      stopAmbient();
      placeLine();
      if (busy.value) settle(pending.value ? frame.text : requestedIndex.value);
    } else if (!busy.value) startAmbient();
  }

  function measure() {
    if (!disposed && content.value) reserveCharacterRows(content.value, members);
  }
  watch(suspended, syncVisibility);
  onMounted(() => {
    previousPrimary = document.body.style.getPropertyValue('--active-character-primary');
    previousInk = document.body.style.getPropertyValue('--active-character-ink');
    media = createMotionQuery();
    media.addEventListener('change', syncVisibility);
    document.addEventListener('visibilitychange', syncVisibility);
    synchronizeTheme();
    posters = $$('.cast-poster');
    copy = $$('.cast-identity, .cast-bio, .cast-quote, .cast-details, .cast-art-caption > *');
    paint(frame);
    nearby = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) warm();
    }, { rootMargin: '700px 0px' });
    nearby.observe(scene.value);
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    observer.observe(scene.value);
    let lastWidth;
    resizeObserver = new ResizeObserver(entries => {
      if (entries.some(entry => entry.target !== content.value)) placeLine();
      const width = entries.find(entry => entry.target === content.value)?.contentRect.width;
      if (width && width !== lastWidth) {
        lastWidth = width;
        measure();
      }
    });
    resizeObserver.observe(content.value);
    document.fonts.ready.then(measure);
    window.addEventListener('hitori:preferences', measure);
    scene.value.querySelectorAll('.cast-tabs, .cast-tabs > button').forEach(el => resizeObserver.observe(el));
  });
  onBeforeUnmount(() => {
    disposed = true;
    generation++;
    cancelAnimationFrame(animation);
    if (window.cancelIdleCallback) cancelIdleCallback(idle);
    else clearTimeout(idle);
    stopAmbient();
    observer?.disconnect();
    nearby?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener('hitori:preferences', measure);
    media?.removeEventListener('change', syncVisibility);
    document.removeEventListener('visibilitychange', syncVisibility);
    for (const [key, oldValue] of [['--active-character-primary', previousPrimary], ['--active-character-ink', previousInk]]) {
      if (oldValue) document.body.style.setProperty(key, oldValue); else document.body.style.removeProperty(key);
    }
  });
  return {
    selectedIndex, requestedIndex, member, announced, busy, pending, failures, boxed,
    selectMember, retry, react, pointerMove, pointerLeave, activeFigure
  };
}
