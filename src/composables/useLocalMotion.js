import { onBeforeUnmount } from 'vue';
import { motionPreference } from '../room/preferences.js';

// State lives in Vue. Cancelling a decoration always exposes the committed state.
export function useLocalMotion() {
  const preference = motionPreference();
  const active = new Map();
  function clear() {
    for (const effect of active.values()) effect.cancel();
    active.clear();
  }
  function play(element, frames, duration = 165) {
    if (!element) return;
    active.get(element)?.cancel();
    if (document.hidden || preference.matches || !element.animate) return;
    const effect = element.animate(frames, { duration, easing: 'cubic-bezier(.2,.75,.25,1)' });
    active.set(element, effect);
    effect.onfinish = effect.oncancel = () => {
      if (active.get(element) === effect) active.delete(element);
    };
  }
  preference.addEventListener('change', clear);
  document.addEventListener('visibilitychange', clear);
  onBeforeUnmount(() => {
    clear();
    preference.removeEventListener('change', clear);
    document.removeEventListener('visibilitychange', clear);
  });
  return { play, clear };
}
