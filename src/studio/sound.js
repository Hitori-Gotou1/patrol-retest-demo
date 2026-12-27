import { tracks } from './layout.js';
import { playOnce,recordSide,streetCue } from './streetSound.js';
const parts = tracks.map(t => t.id);

// Index the actual signal in 10 ms slices once. Reading the stage lights
// then costs only eight peak comparisons per voice, with no PCM copies.
function signalPeaks(out, rate) {
  const block = rate / 100;
  const peaks = new Float32Array(out.length / block);
  let maximum = .0001;
  for (let k = 0; k < peaks.length; k++) {
    let peak = 0;
    for (let i = k * block; i < (k + 1) * block; i++) peak = Math.max(peak, Math.abs(out[i]));
    peaks[k] = peak;
    maximum = Math.max(peak, maximum);
  }
  for (let k = 0; k < peaks.length; k++) peaks[k] /= maximum;
  return peaks;
}

function makeStem(audio, out, rate, peaks = signalPeaks(out, rate)) {
  const buffer = audio.createBuffer(1, out.length, rate);
  buffer.copyToChannel(out, 0);
  return { buffer, peaks };
}

export function createStudioSound() {
  const buffers = new Map(), voices = new Map();
  const levels = new Map();
  let context, master, origin, disposed = false, ready = false;
  let selected = new Set(), volume = .18;
  let pending, cancelStart, worker;

  let notes, custom, melody = null;

  function cache(audio, { part, rate, out, notes: bank }) {
    buffers.set(part, makeStem(audio, out, rate));
    if (part === 'mic') notes = bank.map(data => ({ data, peaks: signalPeaks(data, rate) }));
  }

  // Read-only views for the WAV bounce. Preserve the exact drum noise heard
  // in this session, but let each tape supply its own lead pattern.
  function getStem(id) {
    const buffer = buffers.get(id)?.buffer;
    if (!buffer) return;
    return { rate: buffer.sampleRate, out: buffer.getChannelData(0),
      notes: id === 'mic' ? notes.map(note => note.data) : [] };
  }

  function buildMelody() {
    // Plucks arrived in the same worker message as the original lead. Even
    // live editing only copies samples, leaving the other three loops alone.
    const out = new Float32Array(notes[0].data.length * 16);
    const peaks = new Float32Array(notes[0].peaks.length * 16);
    for (let i = 0; i < 16; i++) {
      const note = notes[melody[i % 8] - 1];
      if (!note) continue;
      out.set(note.data, i * note.data.length);
      peaks.set(note.peaks, i * note.peaks.length);
    }
    return makeStem(context, out, buffers.get('mic').buffer.sampleRate, peaks);
  }

  function setMelody(pattern) {
    if (disposed) return;
    if (pattern !== null) {
      if (!Array.isArray(pattern) || pattern.length !== 8) return;
      for (const key of pattern) if (!Number.isInteger(key) || key < 0 || key > 5) return;
      if (melody && melody.every((key, i) => key === pattern[i])) return;
    } else if (!melody) return;
    melody = pattern?.slice() ?? null;
    custom = undefined;
    sync();
  }

  function meters() {
    if (!ready || !volume || origin == null || context.state !== 'running') return null;
    const now = context.currentTime;
    const time = Math.max(0, now - origin);
    const result = { time, guitar: 0, drums: 0, bass: 0, mic: 0 };
    let active = false;
    for (const [id, { stem, when }] of voices) {
      const level = levels.get(id) ?? 1;
      if (!level) continue;
      active = true;
      const { peaks } = stem;
      const index = Math.floor(time * 100) % peaks.length;
      const count = Math.min(8, 1 + Math.floor((now - when) * 100));
      let peak = 0;
      for (let k = 0; k < count; k++) peak = Math.max(peak, peaks[(index - k + peaks.length) % peaks.length]);
      result[id] = peak * level;
    }
    return active ? result : null;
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
    if (selected.has('mic') && melody && !custom) custom = buildMelody();
    const lead = custom ?? buffers.get('mic');
    const when = context.currentTime + .01;
    for (const [id, { source, fader, stem }] of voices) {
      if (selected.has(id) && (id !== 'mic' || stem === lead)) continue;
      voices.delete(id);
      // Fade out at the exact audio frame the replacement fades in.
      const end = selected.has(id) ? when : now;
      fader.gain.cancelScheduledValues(end);
      fader.gain.setTargetAtTime(0, end, .005);
      source.stop(end + .03);
    }
    if (!selected.size) { origin = undefined; return; }
    origin ??= when;
    for (const id of selected) {
      if (voices.has(id)) continue;
      const source = context.createBufferSource(), fader = context.createGain();
      const stem = id === 'mic' ? lead : buffers.get(id);
      source.buffer = stem.buffer;
      source.loop = true;
      source.connect(fader);
      fader.connect(master);
      source.onended = () => { source.disconnect(); fader.disconnect(); };
      fader.gain.value = 0;
      fader.gain.setTargetAtTime(levels.get(id) ?? 1, when, .005);
      voices.set(id, { source, fader, stem, when });
      source.start(when, (when - origin) % source.buffer.duration);
    }
  }

  function stop() {
    stopPreview();
    endCue();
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
    if (voice) {
      const now = context.currentTime;
      voice.fader.gain.cancelScheduledValues(now);
      voice.fader.gain.setTargetAtTime(gain, now, .012);
    }
  }
  function setVolume(value) {
    volume = Math.max(0, Math.min(.5, Number(value) || 0));
    if (master) master.gain.setTargetAtTime(audition ? volume*.18 : volume, context.currentTime, .012);
    if (audition) audition.gain.gain.setTargetAtTime(volume,audition.audio.currentTime,.01);
  }
  function dispose() {
    disposed = true;
    stop();
    buffers.clear();
    notes = custom = undefined;
  }
  // A private audition must not unlock, start or edit the four-track mix.
  let audition, effect, effectName;
  function stopPreview(){
    if(!audition)return;
    const {audio,gain}=audition;
    audition=null;
    gain.disconnect();
    audio.close().catch(()=>{});
    setVolume(volume);
  }
  async function preview(pattern,done){
    stopPreview();
    if(disposed||!volume)return false;
    let session;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      const audio=new Audio();
      const gain=audio.createGain();
      session=audition={audio,gain};
      gain.connect(audio.destination);
      gain.gain.value=volume;
      setVolume(volume);
      await audio.resume();
      if(audition!==session)return;
      if(audio.state!=='running'){stopPreview();return false;}
      const player=playOnce(audio,gain,recordSide(pattern));
      session.start=audio.currentTime;
      session.duration=player.buffer.duration;
      player.onended=()=>{
        if(audition!==session)return;
        stopPreview();
        done();
      };
      return true;
    }catch{
      if(audition!==session)return;
      stopPreview();return false;
    }
  }
  function previewProgress(){
    if(!audition?.duration)return 0;
    return Math.min(1,(audition.audio.currentTime-audition.start)/audition.duration);
  }
  function endCue(name){
    if(!effect||(name&&effectName!==name))return;
    effect.stop();effect.disconnect();effect=null;
  }
  function cue(name,progress=0){
    if(!ready||!volume||!master||context.state!=='running')return;
    endCue();
    effectName=name;
    effect=playOnce(context,master,streetCue(name),progress);
  }
  return { start, stopPreview, preview, previewProgress, cue, endCue, setTracks, setLevel, setVolume, setMelody, meters, getStem, stop, dispose };
}
