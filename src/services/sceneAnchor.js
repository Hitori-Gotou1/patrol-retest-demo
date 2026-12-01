import { cloudTimeoutMs } from './cloudConnection.js';

/** Wait for preceding lazy chapters before measuring a deep-link target.
 * This runs only for real anchor navigation, never for lightbox query changes. */
export function settledSceneAnchor(hash, timeout = 3000) {
  const ids = ['home', 'about', 'theater', 'gallery', 'video'];
  const target = hash.replace(/^#/, ''), index = ids.indexOf(target);
  if (index < 0) return Promise.resolve();
  return new Promise(resolve => {
    let timer, frame, done = false;
    function finish() {
      if (done) return;
      done = true; clearTimeout(timer);
      window.removeEventListener('hitori:scene-ready', check);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => resolve());
    }
    function check() {
      if (ids.slice(0, index + 1).every(id => {
        const node = document.getElementById(id);
        return node && !node.classList.contains('scene-pending');
      })) finish();
    }
    window.addEventListener('hitori:scene-ready', check);
    timer = setTimeout(finish, timeout);
    check();
  });
}
export async function settledListeningGuide() {
  await settledSceneAnchor('#video', cloudTimeoutMs);
  const gallery = document.getElementById('gallery');
  const video = document.getElementById('video');
  if (!video) return;

  // The initial gallery page can replace the wall above the listening guide.
  if (gallery?.hasAttribute('data-gallery-loading')) {
    await new Promise(resolve => {
      const observer = new MutationObserver(() => {
        if (!gallery.hasAttribute('data-gallery-loading')) finish();
      });
      const deadline = setTimeout(finish, cloudTimeoutMs);
      function finish() { clearTimeout(deadline); observer.disconnect(); resolve(); }
      observer.observe(gallery, { attributeFilter: ['data-gallery-loading'] });
    });
  }

  await settledDocumentPosition(video);
}

export async function settledDocumentPosition(element) {
  await document.fonts.ready;
  await new Promise(resolve => {
    const started = performance.now();
    let previous, stableFrames = 0;
    function check(now) {
      if (!element.isConnected || now - started >= 600) return resolve();
      const top = element.getBoundingClientRect().top + window.scrollY;
      stableFrames = top === previous ? stableFrames + 1 : 0;
      if (stableFrames >= 3) return resolve();
      previous = top;
      requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  });
}
