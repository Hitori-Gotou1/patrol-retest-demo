import { reducedMotion } from '../room/preferences.js';
import { cloudTimeoutMs } from './cloudConnection.js';

let current, stopTracking;

// A newly fetched print can change the wall's row count after the jump.
// Keep the screening room in place until the visitor starts scrolling.
export function trackWall() {
  const wall = document.getElementById('gallery');
  if (!wall || typeof ResizeObserver === 'undefined') return;
  const controller = new AbortController();
  const observer = new ResizeObserver(() => {
    // A slow first visit may still have lazy placeholders when navigation times out.
    const video = document.getElementById('video');
    if (controller.signal.aborted || !video) return;
    const offset = video.getBoundingClientRect().top;
    if (Math.abs(offset) >= 1) window.scrollBy({ top: offset, behavior: 'instant' });
  });
  function stop() {
    controller.abort();
    observer.disconnect();
    clearTimeout(timer);
    stopTracking = undefined;
  }
  function onInput(event) {
    // Choosing a tab or a film can happen before the first gallery page arrives.
    const activation = event.type === 'pointerdown' || event.type === 'touchstart'
      || (event.type === 'keydown' && (event.key === 'Enter' || event.key === ' '));
    if (activation && event.target.closest?.('#video .media-tabs button, #video .video-layout button, #video-player')) return;
    stop();
  }
  const loading = wall.matches('[data-gallery-loading], .scene-pending');
  const timer = setTimeout(stop, loading ? cloudTimeoutMs + 1000 : 1500);
  stopTracking = stop;
  for (const type of ['pointerdown', 'touchstart', 'touchmove', 'wheel', 'keydown', 'pagehide']) {
    window.addEventListener(type, onInput, { passive: true, capture: true, signal: controller.signal });
  }
  const layout = wall.classList.contains('scene-pending') ? wall.parentElement : wall;
  observer.observe(layout, { box: 'border-box' });
}

export function cancelSceneJump() {
  stopTracking?.();
  current?.skipTransition();
  current = undefined;
  document.documentElement.classList.remove('scene-jump');
}

// A long anchor scroll used to play through every intervening chapter.
// Snapshot only the two viewports; keep ordinary reading and adjacent moves native.
export function jumpToScene(element) {
  cancelSceneJump();
  if (Math.abs(element.getBoundingClientRect().top) <= innerHeight * 1.35) return false;
  const land = () => {
    window.scrollTo({ top: scrollY + element.getBoundingClientRect().top, behavior: 'instant' });
    if (element.id === 'video') trackWall();
  };
  if (reducedMotion() || !document.startViewTransition || document.hidden) {
    land();
    return true;
  }
  // Cancel a previous smooth anchor scroll before the browser freezes its snapshot.
  window.scrollTo({ top: window.scrollY, behavior: 'instant' });
  document.documentElement.classList.add('scene-jump');
  const transition = document.startViewTransition(() => {
    if (current === transition && element.isConnected) land();
  });
  current = transition;
  transition.ready.catch(() => {}); // Interrupted by another navigation.
  transition.finished.finally(() => {
    if (current === transition) {
      current = undefined;
      document.documentElement.classList.remove('scene-jump');
    }
  });
  return true;
}
