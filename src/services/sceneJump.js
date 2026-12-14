import { reducedMotion } from '../room/preferences.js';

let current;
export function cancelSceneJump() {
  current?.skipTransition();
  current = undefined;
  document.documentElement.classList.remove('scene-jump');
}

// A long anchor scroll used to play through every intervening chapter.
// Snapshot only the two viewports; keep ordinary reading and adjacent moves native.
export function jumpToScene(element) {
  cancelSceneJump();
  if (reducedMotion() || Math.abs(element.getBoundingClientRect().top) <= innerHeight * 1.35) return false;
  const land = () => window.scrollTo({ top: scrollY + element.getBoundingClientRect().top, behavior: 'instant' });
  if (!document.startViewTransition || document.hidden) {
    land();
    return true;
  }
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
