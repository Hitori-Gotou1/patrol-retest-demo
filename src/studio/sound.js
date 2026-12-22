import { tracks } from './layout.js';
const parts = tracks.map(t => t.id);

export function createStudioSound() {
  const buffers = new Map(), voices = new Map();
  const levels = new Map();
  let context, master, origin, disposed = false, ready = false;
  let selected = new Set(), volume = .18;
  let pending, cancelStart, worker;

  function cache(audio, { part, rate, out }) {
    const buffer = audio.createBuffer(1, out.length, rate);
    buffer.copyToChannel(out, 0);
    buffers.set(part, buffer);
  }

  async function prepare(audio) {
    const missing = parts.filter(id => !buffers.has(id));
    if (!missing.length) return;
    try {
      await new Promise((resolve, reject) => {
        const task = new Worker(new URL('./stems.worker.js', import.meta.url), { type: 'module' });
        worker = task;
        task.onerror = task.onmessageerror = reject;
        task.onmessage = event => {
          if (context !== audio) return;
          try {
            cache(audio, event.data);
            if (buffers.size === parts.length) resolve();
          } catch (error) { reject(error); }
        };
        task.postMessage(missing);
      });
    } catch {
      if (context !== audio) return;
      // Restricted webviews can still play the same arrangement.
      const { renderPart } = await import('./stems.worker.js');
      for (const part of missing) {
        if (context !== audio) return;
        if (!buffers.has(part)) cache(audio, renderPart(part));
      }
    } finally {
      if (context === audio) {
        worker?.terminate();
        worker = undefined;
      }
    }
  }

  function sync() {
    if (!ready) return;
    const now = context.currentTime;
    for (const [id, { source, fader }] of voices) {
      if (selected.has(id)) continue;
      voices.delete(id);
      fader.gain.cancelScheduledValues(now);
      fader.gain.setTargetAtTime(0, now, .005);
      source.stop(now + .03);
    }
    if (!selected.size) { origin = undefined; return; }
    const when = now + .01;
    origin ??= when;
    for (const id of selected) {
      if (voices.has(id)) continue;
      const source = context.createBufferSource(), fader = context.createGain();
      source.buffer = buffers.get(id);
      source.loop = true;
      source.connect(fader);
      fader.connect(master);
      source.onended = () => { source.disconnect(); fader.disconnect(); };
      fader.gain.value = 0;
      fader.gain.setTargetAtTime(levels.get(id) ?? 1, when, .005);
      voices.set(id, { source, fader });
      source.start(when, (when - origin) % source.buffer.duration);
    }
  }

  function stop() {
    ready = false;
    cancelStart?.(false);
    cancelStart = pending = undefined;
    worker?.terminate();
    worker = undefined;
    origin = undefined;
    master?.disconnect();
    master = undefined;
    for (const { source } of voices.values()) source.stop();
    voices.clear();
    const old = context;
    context = undefined;
    if (old && old.state !== 'closed') old.close().catch(() => {});
  }

  async function start() {
    if (disposed) return false;
    if (pending) return pending;
    let audio;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        context = new Audio();
        master = context.createGain();
        master.gain.value = volume;
        master.connect(context.destination);
      }
      audio = context;
      // Unlock immediately inside the user gesture. A stop must settle even
      // when the browser has left resume() pending in a background tab.
      const cancelled = new Promise(resolve => { cancelStart = resolve; });
      const launch = Promise.all([audio.resume(), prepare(audio)]).then(() => {
        if (context !== audio) return false;
        if (audio.state !== 'running') { stop(); return false; }
        ready = true;
        sync();
        return true;
      });
      pending = Promise.race([cancelled, launch]).catch(() => {
        if (context === audio) stop();
        return false;
      });
      return await pending;
    } catch {
      stop();
      return false;
    } finally {
      if (context === audio) cancelStart = pending = undefined;
    }
  }

  function setTracks(ids) {
    if (disposed) return;
    selected = new Set(ids.filter(id => parts.includes(id)));
    sync();
  }
  function setLevel(id, value) {
    if (disposed || !parts.includes(id)) return;
    const gain = Math.max(0, Math.min(1, Number(value) || 0));
    levels.set(id, gain);
    const voice = voices.get(id);
    if (voice) voice.fader.gain.setTargetAtTime(gain, context.currentTime, .012);
  }
  function setVolume(value) {
    volume = Math.max(0, Math.min(.5, Number(value) || 0));
    if (master) master.gain.setTargetAtTime(volume, context.currentTime, .012);
  }
  function dispose() {
    disposed = true;
    stop();
    buffers.clear();
  }
  return { start, setTracks, setLevel, setVolume, stop, dispose };
}
